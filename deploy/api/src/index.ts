import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { serve } from "@hono/node-server";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Queue } from "bullmq";

const app = new Hono();
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const queue = new Queue("scans", { connection: { url: process.env.REDIS_URL! } });
const JWT_SECRET = process.env.JWT_SECRET!;

app.use("*", logger());
app.use("*", cors({
  origin: process.env.CORS_ORIGIN || "*",
  allowHeaders: ["Content-Type", "Authorization"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));

// ============ AUTH MIDDLEWARE ============
async function requireAuth(c: any, next: any) {
  const token = c.req.header("Authorization")?.replace("Bearer ", "");
  if (!token) return c.json({ error: "missing token" }, 401);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    c.set("userId", payload.userId);
    await next();
  } catch {
    return c.json({ error: "invalid token" }, 401);
  }
}

// ============ HEALTH ============
app.get("/health", (c) => c.json({ status: "ok" }));

// ============ AUTH ============
app.post("/auth/signup", async (c) => {
  const { email, password } = await c.req.json();
  if (!email || !password || password.length < 8) {
    return c.json({ error: "email & password (min 8 char) required" }, 400);
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email`,
      [email, hash]
    );
    const token = jwt.sign({ userId: rows[0].id }, JWT_SECRET, { expiresIn: "7d" });
    return c.json({ token, user: rows[0] });
  } catch (e: any) {
    if (e.code === "23505") return c.json({ error: "email already registered" }, 409);
    console.error("signup error:", e);
    return c.json({ error: "signup failed" }, 500);
  }
});

app.post("/auth/login", async (c) => {
  const { email, password } = await c.req.json();
  const { rows } = await db.query(`SELECT id, password_hash FROM users WHERE email=$1`, [email]);
  if (!rows.length) return c.json({ error: "invalid credentials" }, 401);
  const ok = await bcrypt.compare(password, rows[0].password_hash);
  if (!ok) return c.json({ error: "invalid credentials" }, 401);
  const token = jwt.sign({ userId: rows[0].id }, JWT_SECRET, { expiresIn: "7d" });
  return c.json({ token, user: { id: rows[0].id, email } });
});

// ============ TARGETS ============
app.get("/targets", requireAuth, async (c) => {
  const userId = c.get("userId");
  const { rows } = await db.query(
    `SELECT t.*,
       (SELECT COUNT(*) FROM subdomains WHERE target_id=t.id)::int AS subdomains,
       (SELECT COUNT(*) FROM endpoints WHERE target_id=t.id)::int AS endpoints,
       (SELECT COUNT(*) FROM findings WHERE target_id=t.id AND fp=false)::int AS findings,
       (SELECT COUNT(*) FROM findings WHERE target_id=t.id AND severity='critical' AND fp=false)::int AS criticals
     FROM targets t WHERE user_id=$1 ORDER BY created_at DESC`,
    [userId]
  );
  return c.json({ targets: rows });
});

app.post("/targets", requireAuth, async (c) => {
  const userId = c.get("userId");
  const { name, platform, scope, oos, tags, status } = await c.req.json();
  if (!name || !Array.isArray(scope) || !scope.length) {
    return c.json({ error: "name & scope[] required" }, 400);
  }
  const { rows } = await db.query(
    `INSERT INTO targets (user_id, name, platform, scope, oos, tags, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [userId, name, platform || "Private", scope, oos || [], tags || [], status || "active"]
  );
  return c.json({ target: rows[0] });
});

app.delete("/targets/:id", requireAuth, async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  await db.query(`DELETE FROM targets WHERE id=$1 AND user_id=$2`, [id, userId]);
  return c.json({ ok: true });
});

// ============ SCANS ============
app.get("/scans", requireAuth, async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.query("target");
  const { rows } = await db.query(
    `SELECT s.*, t.name AS target_name FROM scans s
     JOIN targets t ON t.id=s.target_id
     WHERE t.user_id=$1 ${targetId ? "AND s.target_id=$2" : ""}
     ORDER BY s.started_at DESC LIMIT 100`,
    targetId ? [userId, targetId] : [userId]
  );
  return c.json({ scans: rows });
});

app.post("/scans", requireAuth, async (c) => {
  const userId = c.get("userId");
  const { targetId, profile, steps } = await c.req.json();
  const { rows: t } = await db.query(`SELECT id, scope FROM targets WHERE id=$1 AND user_id=$2`, [targetId, userId]);
  if (!t.length) return c.json({ error: "target not found" }, 404);

  const stepList = (steps || ["subfinder", "httpx", "katana", "ffuf", "nuclei"])
    .map((tool: string) => ({ tool, status: "pending", found: 0 }));

  const { rows } = await db.query(
    `INSERT INTO scans (target_id, profile, status, steps) VALUES ($1, $2, 'queued', $3) RETURNING *`,
    [targetId, profile, JSON.stringify(stepList)]
  );

  // Dispatch ke worker queue
  await queue.add("scan", {
    scanId: rows[0].id,
    targetId,
    scope: t[0].scope,
    steps: stepList.map((s: any) => s.tool),
  });

  return c.json({ scan: rows[0] });
});

app.delete("/scans/:id", requireAuth, async (c) => {
  const id = c.req.param("id");
  const userId = c.get("userId");
  await db.query(
    `DELETE FROM scans WHERE id=$1 AND target_id IN (SELECT id FROM targets WHERE user_id=$2)`,
    [id, userId]
  );
  return c.json({ ok: true });
});

// ============ ENDPOINTS (real scan results) ============
app.get("/endpoints", requireAuth, async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.query("target");
  if (!targetId) return c.json({ error: "target query required" }, 400);
  const { rows } = await db.query(
    `SELECT e.* FROM endpoints e
     JOIN targets t ON t.id=e.target_id
     WHERE t.user_id=$1 AND e.target_id=$2
     ORDER BY e.discovered_at DESC LIMIT 5000`,
    [userId, targetId]
  );
  return c.json({ endpoints: rows });
});

app.get("/subdomains", requireAuth, async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.query("target");
  if (!targetId) return c.json({ error: "target query required" }, 400);
  const { rows } = await db.query(
    `SELECT s.* FROM subdomains s
     JOIN targets t ON t.id=s.target_id
     WHERE t.user_id=$1 AND s.target_id=$2
     ORDER BY s.discovered_at DESC`,
    [userId, targetId]
  );
  return c.json({ subdomains: rows });
});

app.get("/findings", requireAuth, async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.query("target");
  if (!targetId) return c.json({ error: "target query required" }, 400);
  const { rows } = await db.query(
    `SELECT f.* FROM findings f
     JOIN targets t ON t.id=f.target_id
     WHERE t.user_id=$1 AND f.target_id=$2
     ORDER BY
       CASE f.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE 5 END,
       f.discovered_at DESC`,
    [userId, targetId]
  );
  return c.json({ findings: rows });
});

// ============ PROFILES ============
app.get("/profiles", requireAuth, async (c) => {
  const userId = c.get("userId");
  const { rows } = await db.query(`SELECT * FROM profiles WHERE user_id=$1 ORDER BY created_at DESC`, [userId]);
  return c.json({ profiles: rows });
});

app.post("/profiles", requireAuth, async (c) => {
  const userId = c.get("userId");
  const { name, description, steps, schedule } = await c.req.json();
  if (!name || !Array.isArray(steps) || !steps.length) {
    return c.json({ error: "name & steps[] required" }, 400);
  }
  const { rows } = await db.query(
    `INSERT INTO profiles (user_id, name, description, steps, schedule) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, name, description || "", JSON.stringify(steps), schedule || null]
  );
  return c.json({ profile: rows[0] });
});

app.delete("/profiles/:id", requireAuth, async (c) => {
  const userId = c.get("userId");
  await db.query(`DELETE FROM profiles WHERE id=$1 AND user_id=$2`, [c.req.param("id"), userId]);
  return c.json({ ok: true });
});

const port = Number(process.env.PORT || 8080);
serve({ fetch: app.fetch, port });
console.log(`[BugHunter API] listening on :${port}`);
