import { Worker } from "bullmq";
import { Pool } from "pg";
import { spawn } from "child_process";

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const REDIS_URL = process.env.REDIS_URL!;

type Job = {
  scanId: string;
  targetId: string;
  scope: string[];
  steps: string[];
};

// Sanitize input — only allow domains/subdomains, no shell metacharacters
function sanitize(input: string): string {
  return input.replace(/[^a-zA-Z0-9.\-_:/*]/g, "");
}

// Run command with safe args (no shell) — capture stdout line-by-line
function runTool(cmd: string, args: string[], onLine: (line: string) => void): Promise<number> {
  return new Promise((resolve) => {
    const proc = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let buf = "";
    proc.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const line of lines) if (line.trim()) onLine(line.trim());
    });
    proc.stderr.on("data", (chunk) => console.log(`[${cmd}] ${chunk.toString().trim()}`));
    proc.on("close", (code) => {
      if (buf.trim()) onLine(buf.trim());
      resolve(code || 0);
    });
    proc.on("error", (e) => { console.error(`[${cmd}] spawn error:`, e); resolve(1); });
  });
}

async function updateScanStatus(scanId: string, patch: Record<string, any>) {
  const fields = Object.keys(patch).map((k, i) => `${k}=$${i + 2}`).join(", ");
  const values = Object.values(patch).map(v => typeof v === "object" ? JSON.stringify(v) : v);
  await db.query(`UPDATE scans SET ${fields} WHERE id=$1`, [scanId, ...values]);
}

async function getScan(scanId: string) {
  const { rows } = await db.query(`SELECT * FROM scans WHERE id=$1`, [scanId]);
  return rows[0];
}

async function setStep(scanId: string, idx: number, patch: { status?: string; found?: number }) {
  const scan = await getScan(scanId);
  const steps = scan.steps;
  steps[idx] = { ...steps[idx], ...patch };
  const progress = Math.round((steps.filter((s: any) => s.status === "done").length / steps.length) * 100);
  await updateScanStatus(scanId, { steps, progress });
}

// ============ TOOL RUNNERS ============
async function runSubfinder(targetId: string, domain: string, scanId: string, idx: number) {
  const found = new Set<string>();
  await runTool("subfinder", ["-d", domain, "-silent", "-all"], async (line) => {
    if (!line || found.has(line)) return;
    found.add(line);
    await db.query(
      `INSERT INTO subdomains (target_id, host) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [targetId, line]
    ).catch(() => {});
  });
  await setStep(scanId, idx, { status: "done", found: found.size });
  return Array.from(found);
}

async function runHttpx(targetId: string, hosts: string[], scanId: string, idx: number) {
  if (!hosts.length) { await setStep(scanId, idx, { status: "done", found: 0 }); return []; }
  const alive: string[] = [];
  const args = ["-silent", "-status-code", "-title", "-tech-detect", "-json", "-l", "/dev/stdin"];
  await new Promise<void>((resolve) => {
    const proc = spawn("httpx", args);
    proc.stdin.write(hosts.join("\n"));
    proc.stdin.end();
    let buf = "";
    proc.stdout.on("data", (c) => {
      buf += c.toString();
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const j = JSON.parse(line);
          alive.push(j.url);
          db.query(
            `UPDATE subdomains SET status_code=$1, title=$2, tech=$3 WHERE target_id=$4 AND host=$5`,
            [j.status_code || null, j.title || null, j.tech || [], targetId, j.input || j.host]
          ).catch(() => {});
        } catch {}
      }
    });
    proc.on("close", () => resolve());
  });
  await setStep(scanId, idx, { status: "done", found: alive.length });
  return alive;
}

async function runKatana(targetId: string, urls: string[], scanId: string, idx: number) {
  let count = 0;
  for (const url of urls.slice(0, 20)) {
    await runTool("katana", ["-u", url, "-d", "3", "-silent", "-jc"], async (line) => {
      await db.query(
        `INSERT INTO endpoints (target_id, url, source) VALUES ($1, $2, 'katana') ON CONFLICT DO NOTHING`,
        [targetId, line]
      ).catch(() => {});
      count++;
    });
  }
  await setStep(scanId, idx, { status: "done", found: count });
}

async function runGau(targetId: string, domain: string, scanId: string, idx: number) {
  let count = 0;
  await runTool("gau", [domain, "--threads", "5"], async (line) => {
    await db.query(
      `INSERT INTO endpoints (target_id, url, source) VALUES ($1, $2, 'gau') ON CONFLICT DO NOTHING`,
      [targetId, line]
    ).catch(() => {});
    count++;
  });
  await setStep(scanId, idx, { status: "done", found: count });
}

async function runFfuf(targetId: string, urls: string[], scanId: string, idx: number) {
  let count = 0;
  const wordlist = "/wordlists/OneListForAll/onelistforallmicro.txt";
  for (const url of urls.slice(0, 10)) {
    const tmp = `/tmp/ffuf-${Date.now()}.json`;
    await runTool("ffuf", [
      "-u", `${url.replace(/\/$/, "")}/FUZZ`,
      "-w", wordlist,
      "-mc", "200,301,302,403",
      "-fc", "404",
      "-t", "40",
      "-s",
      "-o", tmp, "-of", "json",
    ], () => {});
    try {
      const fs = await import("fs/promises");
      const data = JSON.parse(await fs.readFile(tmp, "utf8"));
      for (const r of data.results || []) {
        await db.query(
          `INSERT INTO endpoints (target_id, url, status_code, length, source) VALUES ($1, $2, $3, $4, 'ffuf') ON CONFLICT DO NOTHING`,
          [targetId, r.url, r.status, r.length]
        ).catch(() => {});
        count++;
      }
      await fs.unlink(tmp).catch(() => {});
    } catch {}
  }
  await setStep(scanId, idx, { status: "done", found: count });
}

async function runNuclei(targetId: string, urls: string[], scanId: string, idx: number) {
  if (!urls.length) { await setStep(scanId, idx, { status: "done", found: 0 }); return; }
  let count = 0;
  await new Promise<void>((resolve) => {
    const proc = spawn("nuclei", ["-silent", "-severity", "critical,high,medium", "-jsonl", "-l", "/dev/stdin"]);
    proc.stdin.write(urls.join("\n"));
    proc.stdin.end();
    let buf = "";
    proc.stdout.on("data", (c) => {
      buf += c.toString();
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const j = JSON.parse(line);
          db.query(
            `INSERT INTO findings (target_id, severity, title, url, template, description) VALUES ($1, $2, $3, $4, $5, $6)`,
            [targetId, j.info?.severity || "info", j.info?.name || "Untitled", j["matched-at"] || j.host, j["template-id"], j.info?.description || ""]
          ).catch(() => {});
          count++;
        } catch {}
      }
    });
    proc.on("close", () => resolve());
  });
  await setStep(scanId, idx, { status: "done", found: count });
}

// ============ JOB HANDLER ============
new Worker<Job>("scans", async (job) => {
  const { scanId, targetId, scope, steps } = job.data;
  console.log(`[worker] Scan ${scanId} started — target scope: ${scope.join(", ")}`);

  await updateScanStatus(scanId, { status: "running" });

  const domain = sanitize(scope[0].replace(/^\*\./, ""));
  let subs: string[] = [];
  let alive: string[] = [];

  for (let i = 0; i < steps.length; i++) {
    const tool = steps[i];
    console.log(`[worker] [${scanId}] step ${i + 1}/${steps.length}: ${tool}`);
    await setStep(scanId, i, { status: "running" });

    try {
      switch (tool) {
        case "subfinder": subs = await runSubfinder(targetId, domain, scanId, i); break;
        case "httpx": alive = await runHttpx(targetId, subs.length ? subs : [domain], scanId, i); break;
        case "katana": await runKatana(targetId, alive.length ? alive : [`https://${domain}`], scanId, i); break;
        case "gau":
        case "waybackurls": await runGau(targetId, domain, scanId, i); break;
        case "ffuf": await runFfuf(targetId, alive.length ? alive : [`https://${domain}`], scanId, i); break;
        case "nuclei": await runNuclei(targetId, alive.length ? alive : [`https://${domain}`], scanId, i); break;
        default:
          console.log(`[worker] unsupported tool: ${tool} — skipping`);
          await setStep(scanId, i, { status: "done", found: 0 });
      }
    } catch (e) {
      console.error(`[worker] step ${tool} failed:`, e);
      await setStep(scanId, i, { status: "failed", found: 0 });
    }
  }

  await updateScanStatus(scanId, { status: "completed", ended_at: new Date(), progress: 100 });
  console.log(`[worker] Scan ${scanId} completed`);
}, {
  connection: { url: REDIS_URL },
  concurrency: 1,
});

console.log("[BugHunter Worker] ready · waiting for jobs");
