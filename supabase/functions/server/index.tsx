import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();
const PREFIX = "/make-server-37e24619";

app.use("*", logger(console.log));
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

app.get(`${PREFIX}/health`, (c) => c.json({ status: "ok" }));

// ============ TARGETS ============
app.get(`${PREFIX}/targets`, async (c) => {
  try {
    const items = await kv.getByPrefix("target:");
    return c.json({ targets: items });
  } catch (e) {
    console.log(`Error listing targets: ${e}`);
    return c.json({ error: `Failed to list targets: ${e}` }, 500);
  }
});

app.post(`${PREFIX}/targets`, async (c) => {
  try {
    const body = await c.req.json();
    if (!body.name || !body.scope || !Array.isArray(body.scope) || body.scope.length === 0) {
      return c.json({ error: "name and scope[] required" }, 400);
    }
    const id = `t${Date.now()}`;
    const target = {
      id,
      name: body.name,
      platform: body.platform || "Private",
      scope: body.scope,
      oos: body.oos || [],
      tags: body.tags || [],
      status: body.status || "active",
      createdAt: new Date().toISOString().slice(0, 10),
      stats: { subdomains: 0, endpoints: 0, findings: 0, criticals: 0 },
    };
    await kv.set(`target:${id}`, target);
    return c.json({ target });
  } catch (e) {
    console.log(`Error creating target: ${e}`);
    return c.json({ error: `Failed to create target: ${e}` }, 500);
  }
});

app.delete(`${PREFIX}/targets/:id`, async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`target:${id}`);
    const scans = await kv.getByPrefix(`scan:${id}:`);
    if (scans.length) await kv.mdel(scans.map((s: any) => `scan:${id}:${s.id}`));
    return c.json({ ok: true });
  } catch (e) {
    console.log(`Error deleting target: ${e}`);
    return c.json({ error: `Failed to delete target: ${e}` }, 500);
  }
});

app.put(`${PREFIX}/targets/:id`, async (c) => {
  try {
    const id = c.req.param("id");
    const patch = await c.req.json();
    const existing = await kv.get(`target:${id}`);
    if (!existing) return c.json({ error: "target not found" }, 404);
    const updated = { ...existing, ...patch, id };
    await kv.set(`target:${id}`, updated);
    return c.json({ target: updated });
  } catch (e) {
    console.log(`Error updating target: ${e}`);
    return c.json({ error: `Failed to update target: ${e}` }, 500);
  }
});

// ============ SCANS ============
app.get(`${PREFIX}/scans`, async (c) => {
  try {
    const targetId = c.req.query("target");
    const prefix = targetId ? `scan:${targetId}:` : "scan:";
    const items = await kv.getByPrefix(prefix);
    items.sort((a: any, b: any) => (b.startedAt || "").localeCompare(a.startedAt || ""));
    return c.json({ scans: items });
  } catch (e) {
    console.log(`Error listing scans: ${e}`);
    return c.json({ error: `Failed to list scans: ${e}` }, 500);
  }
});

app.post(`${PREFIX}/scans`, async (c) => {
  try {
    const body = await c.req.json();
    if (!body.targetId || !body.profile) {
      return c.json({ error: "targetId and profile required" }, 400);
    }
    const target = await kv.get(`target:${body.targetId}`);
    if (!target) return c.json({ error: "target not found" }, 404);

    const id = `s${Date.now()}`;
    const defaultSteps = ["subfinder", "httpx", "katana", "ffuf", "nuclei"];
    const scan = {
      id,
      targetId: body.targetId,
      targetName: target.name,
      profile: body.profile,
      status: "running",
      progress: 0,
      startedAt: new Date().toISOString(),
      duration: "0s",
      steps: (body.steps || defaultSteps).map((tool: string) => ({
        tool, status: "pending", found: 0,
      })),
    };
    await kv.set(`scan:${body.targetId}:${id}`, scan);
    return c.json({ scan });
  } catch (e) {
    console.log(`Error creating scan: ${e}`);
    return c.json({ error: `Failed to create scan: ${e}` }, 500);
  }
});

app.put(`${PREFIX}/scans/:targetId/:id`, async (c) => {
  try {
    const { targetId, id } = c.req.param();
    const patch = await c.req.json();
    const existing = await kv.get(`scan:${targetId}:${id}`);
    if (!existing) return c.json({ error: "scan not found" }, 404);
    const updated = { ...existing, ...patch };
    await kv.set(`scan:${targetId}:${id}`, updated);

    // Sync stats ke target kalau scan complete
    if (patch.status === "completed") {
      const target = await kv.get(`target:${targetId}`);
      if (target) {
        const found = updated.steps.reduce((a: number, b: any) => a + (b.found || 0), 0);
        target.stats = {
          ...target.stats,
          subdomains: target.stats.subdomains + (updated.steps.find((s: any) => s.tool === "subfinder")?.found || 0),
          endpoints: target.stats.endpoints + found,
        };
        await kv.set(`target:${targetId}`, target);
      }
    }

    return c.json({ scan: updated });
  } catch (e) {
    console.log(`Error updating scan: ${e}`);
    return c.json({ error: `Failed to update scan: ${e}` }, 500);
  }
});

app.delete(`${PREFIX}/scans/:targetId/:id`, async (c) => {
  try {
    const { targetId, id } = c.req.param();
    await kv.del(`scan:${targetId}:${id}`);
    return c.json({ ok: true });
  } catch (e) {
    console.log(`Error deleting scan: ${e}`);
    return c.json({ error: `Failed to delete scan: ${e}` }, 500);
  }
});

// ============ PROFILES (Workflow templates) ============
app.get(`${PREFIX}/profiles`, async (c) => {
  try {
    const items = await kv.getByPrefix("profile:");
    return c.json({ profiles: items });
  } catch (e) {
    console.log(`Error listing profiles: ${e}`);
    return c.json({ error: `Failed to list profiles: ${e}` }, 500);
  }
});

app.post(`${PREFIX}/profiles`, async (c) => {
  try {
    const body = await c.req.json();
    if (!body.name || !Array.isArray(body.steps) || body.steps.length === 0) {
      return c.json({ error: "name and steps[] required" }, 400);
    }
    const id = `p${Date.now()}`;
    const profile = {
      id,
      name: body.name,
      description: body.description || "Custom workflow",
      steps: body.steps,
      schedule: body.schedule || null,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    await kv.set(`profile:${id}`, profile);
    return c.json({ profile });
  } catch (e) {
    console.log(`Error creating profile: ${e}`);
    return c.json({ error: `Failed to create profile: ${e}` }, 500);
  }
});

app.delete(`${PREFIX}/profiles/:id`, async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`profile:${id}`);
    return c.json({ ok: true });
  } catch (e) {
    console.log(`Error deleting profile: ${e}`);
    return c.json({ error: `Failed to delete profile: ${e}` }, 500);
  }
});

Deno.serve(app.fetch);
