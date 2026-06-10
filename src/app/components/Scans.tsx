import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Play, Trash2, Terminal, RefreshCw } from "lucide-react";
import { useScans, deleteScan } from "../lib/store";
import { useEffect } from "react";
import { toast } from "sonner";

const statusColor: any = {
  running: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  completed: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  failed: "bg-red-500/10 text-red-400 border-red-500/30",
  queued: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
};

export function Scans() {
  const { scans, loading, refresh } = useScans();
  const running = scans.find(s => s.status === "running");

  // Auto-refresh every 3s saat ada scan running
  useEffect(() => {
    if (!running) return;
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [running, refresh]);

  return (
    <div className="p-6 space-y-4 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-zinc-100 font-mono">$ scans --all</h1>
          <p className="text-sm text-zinc-500 font-mono mt-1">
            # {loading ? "loading..." : `${scans.length} scans · ${scans.filter(s => s.status === "running").length} running · ${scans.filter(s => s.status === "completed").length} completed`}
          </p>
        </div>
        <Button variant="outline" onClick={refresh} className="border-zinc-800 bg-zinc-900 text-zinc-100 font-mono">
          <RefreshCw className="size-4 mr-1" /> Refresh
        </Button>
      </div>

      {running && (
        <Card className="bg-zinc-900 border-emerald-500/30 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Terminal className="size-4 text-emerald-400" />
                <div className="text-zinc-100 font-mono">{running.targetName} → {running.profile}</div>
                <Badge className={`${statusColor[running.status]} border font-mono text-[10px]`}>
                  <div className="size-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse" />
                  RUNNING
                </Badge>
              </div>
              <div className="text-xs text-zinc-500 font-mono mt-1">
                started {new Date(running.startedAt).toLocaleTimeString()} · elapsed {running.duration}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 mb-4">
            <Progress value={running.progress} className="h-2 bg-zinc-800" />
            <span className="text-sm font-mono text-zinc-300">{running.progress}%</span>
          </div>

          <div className="bg-zinc-950 rounded p-3 max-h-64 overflow-y-auto font-mono text-xs space-y-1">
            <div className="text-zinc-600">[{new Date(running.startedAt).toLocaleTimeString()}] $ bughunter scan --target {running.targetName} --profile {running.profile}</div>
            {running.steps.map((s, i) => (
              <div key={i} className={
                s.status === "done" ? "text-emerald-400" :
                s.status === "running" ? "text-cyan-400 animate-pulse" :
                s.status === "failed" ? "text-red-400" : "text-zinc-600"
              }>
                {s.status === "done" && `✓ ${s.tool} · ${s.found} items found`}
                {s.status === "running" && `▶ ${s.tool} · processing...`}
                {s.status === "pending" && `○ ${s.tool} · pending`}
                {s.status === "failed" && `✗ ${s.tool} · failed`}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-5 gap-2 mt-4">
            {running.steps.map((s, i) => (
              <div key={i} className={`p-2 rounded text-center text-[10px] font-mono ${
                s.status === "done" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" :
                s.status === "running" ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 animate-pulse" :
                "bg-zinc-950 text-zinc-600 border border-zinc-800"
              }`}>
                <div className="truncate">{s.tool}</div>
                <div className="mt-1">{s.found > 0 ? `+${s.found}` : "—"}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div>
        <div className="text-zinc-100 font-mono mb-3">History</div>
        {scans.filter(s => s.status !== "running").length === 0 ? (
          <Card className="bg-zinc-900 border-zinc-800 p-12 text-center font-mono text-zinc-500">
            no scan history yet — buka Targets → Start Scan untuk mulai
          </Card>
        ) : (
          <div className="space-y-2">
            {scans.filter(s => s.status !== "running").map((s) => (
              <Card key={s.id} className="bg-zinc-900 border-zinc-800 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Badge className={`${statusColor[s.status]} border font-mono text-[10px] uppercase`}>{s.status}</Badge>
                    <div>
                      <div className="text-zinc-100 font-mono text-sm">{s.targetName}</div>
                      <div className="text-xs text-zinc-500 font-mono mt-0.5">
                        {s.profile} · {new Date(s.startedAt).toLocaleString()} · {s.duration}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-xs font-mono text-zinc-500">
                      {s.steps.reduce((a, b) => a + b.found, 0)} items found
                    </div>
                    <Button variant="ghost" size="icon" onClick={async () => {
                      if (!confirm("Delete scan?")) return;
                      try { await deleteScan(s.targetId, s.id); toast.success("Scan dihapus"); }
                      catch (e: any) { toast.error(e.message); }
                    }} className="text-zinc-500 hover:text-red-400">
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
