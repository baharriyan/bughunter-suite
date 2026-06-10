import { useState, useEffect, useCallback } from "react";
import { projectId, publicAnonKey } from "../../../utils/supabase/info";
import { targets as seedTargets, type Target } from "./mockData";

const BASE = `https://${projectId}.supabase.co/functions/v1/make-server-37e24619`;
const HEADERS = { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` };

export let backendAvailable = true;

async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    const res = await fetch(`${BASE}${path}`, { ...init, headers: { ...HEADERS, ...(init.headers || {}) } });
    const text = await res.text();
    let data: any;
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!res.ok) {
      console.error(`[BugHunter API] ${init.method || "GET"} ${path} failed (${res.status}):`, data);
      if (res.status === 404) backendAvailable = false;
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    backendAvailable = true;
    return data;
  } catch (e: any) {
    if (e.message?.includes("Failed to fetch")) {
      backendAvailable = false;
      throw new Error("Backend unreachable — redeploy edge function di Make Settings");
    }
    throw e;
  }
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

let cache: Target[] = [];
let seedDone = false;

async function fetchAll(): Promise<Target[]> {
  try {
    const { targets } = await api<{ targets: Target[] }>("/targets");
    if ((!targets || targets.length === 0) && !seedDone) {
      seedDone = true;
      for (const t of seedTargets) {
        await api("/targets", {
          method: "POST",
          body: JSON.stringify({ name: t.name, platform: t.platform, scope: t.scope, oos: t.oos, tags: t.tags, status: t.status }),
        }).catch(() => {});
      }
      const refreshed = await api<{ targets: Target[] }>("/targets");
      return refreshed.targets || seedTargets;
    }
    return targets || [];
  } catch (e) {
    console.warn("[BugHunter] Backend unavailable, using local seed data");
    return seedTargets;
  }
}

export function useTargets() {
  const [data, setData] = useState<Target[]>(cache);
  const [loading, setLoading] = useState(!cache.length);

  const refresh = useCallback(async () => {
    setLoading(true);
    const items = await fetchAll();
    cache = items;
    setData([...cache]);
    setLoading(false);
    notify();
  }, []);

  useEffect(() => {
    const sync = () => setData([...cache]);
    listeners.add(sync);
    if (cache.length) setData([...cache]);
    else refresh();
    return () => { listeners.delete(sync); };
  }, [refresh]);

  const addTarget = async (t: Omit<Target, "id" | "createdAt" | "stats">) => {
    const { target } = await api<{ target: Target }>("/targets", { method: "POST", body: JSON.stringify(t) });
    cache = [target, ...cache];
    notify();
    return target;
  };

  const removeTarget = async (id: string) => {
    await api(`/targets/${id}`, { method: "DELETE" });
    cache = cache.filter((t) => t.id !== id);
    notify();
  };

  const updateTarget = async (id: string, patch: Partial<Target>) => {
    const { target } = await api<{ target: Target }>(`/targets/${id}`, { method: "PUT", body: JSON.stringify(patch) });
    cache = cache.map((t) => (t.id === id ? target : t));
    notify();
  };

  return { targets: data, loading, refresh, addTarget, removeTarget, updateTarget };
}

// ============ SCANS ============
export type ScanRecord = {
  id: string;
  targetId: string;
  targetName: string;
  profile: string;
  status: "running" | "completed" | "failed" | "queued";
  progress: number;
  startedAt: string;
  duration: string;
  steps: { tool: string; status: "done" | "running" | "pending" | "failed"; found: number }[];
};

let scanCache: ScanRecord[] = [];
const scanListeners = new Set<() => void>();
const notifyScans = () => scanListeners.forEach((fn) => fn());

export function useScans() {
  const [data, setData] = useState<ScanRecord[]>(scanCache);
  const [loading, setLoading] = useState(!scanCache.length);

  const refresh = useCallback(async () => {
    try {
      const { scans } = await api<{ scans: ScanRecord[] }>("/scans");
      scanCache = scans || [];
      setData(scanCache);
    } catch (e) {
      console.error("[BugHunter] fetchScans error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const sync = () => setData([...scanCache]);
    scanListeners.add(sync);
    refresh();
    return () => { scanListeners.delete(sync); };
  }, [refresh]);

  return { scans: data, loading, refresh };
}

export async function createScan(targetId: string, profile: string, steps?: string[]): Promise<ScanRecord> {
  const { scan } = await api<{ scan: ScanRecord }>("/scans", {
    method: "POST",
    body: JSON.stringify({ targetId, profile, steps }),
  });
  scanCache = [scan, ...scanCache];
  notifyScans();
  // mulai simulasi progress di background
  simulateScanProgress(scan);
  return scan;
}

export async function updateScan(targetId: string, id: string, patch: Partial<ScanRecord>): Promise<ScanRecord> {
  const { scan } = await api<{ scan: ScanRecord }>(`/scans/${targetId}/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  scanCache = scanCache.map(s => s.id === id ? scan : s);
  notifyScans();
  return scan;
}

export async function deleteScan(targetId: string, id: string): Promise<void> {
  await api(`/scans/${targetId}/${id}`, { method: "DELETE" });
  scanCache = scanCache.filter(s => s.id !== id);
  notifyScans();
}

// Simulator scan progress — realistic mock pakai random found counts
async function simulateScanProgress(scan: ScanRecord) {
  const steps = [...scan.steps];
  let current = { ...scan, steps };
  const started = Date.now();

  for (let i = 0; i < steps.length; i++) {
    steps[i] = { ...steps[i], status: "running" };
    current = { ...current, steps: [...steps], progress: Math.floor((i / steps.length) * 100) };
    try { await updateScan(scan.targetId, scan.id, current); } catch {}
    await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000));

    const foundMap: Record<string, [number, number]> = {
      subfinder: [20, 300], amass: [10, 150], httpx: [10, 200],
      katana: [200, 5000], gau: [100, 3000], waybackurls: [100, 2500],
      ffuf: [50, 500], feroxbuster: [30, 400], kiterunner: [100, 800],
      arjun: [5, 100], x8: [5, 80], xnLinkFinder: [50, 600],
      SecretFinder: [0, 30], nuclei: [0, 25], dalfox: [0, 15], subjack: [0, 5],
    };
    const range = foundMap[steps[i].tool] || [10, 200];
    const found = range[0] + Math.floor(Math.random() * (range[1] - range[0]));

    steps[i] = { ...steps[i], status: "done", found };
    const elapsed = Math.floor((Date.now() - started) / 1000);
    current = {
      ...current,
      steps: [...steps],
      progress: Math.floor(((i + 1) / steps.length) * 100),
      duration: `${Math.floor(elapsed / 60)}m ${elapsed % 60}s`,
    };
    try { await updateScan(scan.targetId, scan.id, current); } catch {}
  }

  // Mark complete
  const elapsed = Math.floor((Date.now() - started) / 1000);
  try {
    await updateScan(scan.targetId, scan.id, {
      ...current,
      status: "completed",
      progress: 100,
      duration: `${Math.floor(elapsed / 60)}m ${elapsed % 60}s`,
    });
  } catch {}
}

// ============ PROFILES ============
export type ProfileRecord = {
  id: string;
  name: string;
  description: string;
  steps: string[];
  schedule?: string | null;
  createdAt: string;
};

let profileCache: ProfileRecord[] = [];
const profileListeners = new Set<() => void>();
const notifyProfiles = () => profileListeners.forEach((fn) => fn());

export function useProfiles() {
  const [data, setData] = useState<ProfileRecord[]>(profileCache);
  const [loading, setLoading] = useState(!profileCache.length);

  const refresh = useCallback(async () => {
    try {
      const { profiles } = await api<{ profiles: ProfileRecord[] }>("/profiles");
      profileCache = profiles || [];
      setData(profileCache);
    } catch (e) {
      console.error("[BugHunter] fetchProfiles error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const sync = () => setData([...profileCache]);
    profileListeners.add(sync);
    refresh();
    return () => { profileListeners.delete(sync); };
  }, [refresh]);

  return { profiles: data, loading, refresh };
}

export async function createProfile(profile: Omit<ProfileRecord, "id" | "createdAt">): Promise<ProfileRecord> {
  const { profile: p } = await api<{ profile: ProfileRecord }>("/profiles", {
    method: "POST",
    body: JSON.stringify(profile),
  });
  profileCache = [p, ...profileCache];
  notifyProfiles();
  return p;
}

export async function deleteProfile(id: string): Promise<void> {
  await api(`/profiles/${id}`, { method: "DELETE" });
  profileCache = profileCache.filter(p => p.id !== id);
  notifyProfiles();
}
