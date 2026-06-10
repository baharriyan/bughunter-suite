import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Activity, AlertTriangle, Bug, Globe, Target as TargetIcon, TrendingUp, Zap } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { activityFeed } from "../lib/mockData";
import { useTargets, useScans, backendAvailable } from "../lib/store";
import { useId } from "react";

const chartData = [
  { day: "Sen", endpoints: 1240, findings: 4 },
  { day: "Sel", endpoints: 1832, findings: 7 },
  { day: "Rab", endpoints: 2103, findings: 5 },
  { day: "Kam", endpoints: 1872, findings: 9 },
  { day: "Jum", endpoints: 2541, findings: 12 },
  { day: "Sab", endpoints: 1923, findings: 6 },
  { day: "Min", endpoints: 2832, findings: 14 },
];

const sevData = [
  { name: "Critical", count: 3, fill: "#ef4444" },
  { name: "High", count: 8, fill: "#f97316" },
  { name: "Medium", count: 14, fill: "#eab308" },
  { name: "Low", count: 23, fill: "#3b82f6" },
  { name: "Info", count: 41, fill: "#71717a" },
];

const StatCard = ({ icon: Icon, label, value, change, color }: any) => (
  <Card className="bg-zinc-900 border-zinc-800 p-4">
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">{label}</div>
        <div className="text-2xl text-zinc-100 mt-1 font-mono">{value}</div>
        {change && <div className="text-xs text-emerald-400 mt-1 font-mono">↑ {change}</div>}
      </div>
      <div className={`p-2 rounded ${color}`}>
        <Icon className="size-4 text-zinc-100" />
      </div>
    </div>
  </Card>
);

export function Dashboard() {
  const { targets } = useTargets();
  const { scans } = useScans();
  const gradId = useId().replace(/:/g, "");
  const runningScan = scans.find((s) => s.status === "running");
  const totalSubs = targets.reduce((a, t) => a + t.stats.subdomains, 0);
  const totalEndpoints = targets.reduce((a, t) => a + t.stats.endpoints, 0);
  const totalCrit = targets.reduce((a, t) => a + t.stats.criticals, 0);

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full">
      {!backendAvailable && (
        <Card className="bg-amber-500/10 border-amber-500/30 p-3 flex items-center gap-3">
          <AlertTriangle className="size-4 text-amber-400 shrink-0" />
          <div className="text-xs font-mono text-amber-300 flex-1">
            <strong>Backend unreachable.</strong> Edge function belum di-deploy. App jalan pakai local seed data.
            Deploy dari <strong>Make Settings → Supabase → Deploy Functions</strong> untuk aktifkan persistence.
          </div>
        </Card>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-zinc-100 font-mono">$ dashboard --overview</h1>
          <p className="text-sm text-zinc-500 font-mono mt-1"># real-time status semua target kamu</p>
        </div>
        <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono">
          <div className="size-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
          1 scan aktif
        </Badge>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard icon={TargetIcon} label="Total Targets" value={targets.length.toString()} change="live" color="bg-cyan-500/20" />
        <StatCard icon={Globe} label="Subdomains" value={totalSubs.toLocaleString()} change="from supabase" color="bg-blue-500/20" />
        <StatCard icon={Bug} label="Endpoints" value={totalEndpoints.toLocaleString()} change="from supabase" color="bg-purple-500/20" />
        <StatCard icon={AlertTriangle} label="Critical Findings" value={totalCrit.toString()} change={totalCrit > 0 ? "needs attention" : "all clear"} color="bg-red-500/20" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-zinc-900 border-zinc-800 p-4 col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-zinc-100 font-mono">Endpoint Discovery Trend</div>
              <div className="text-xs text-zinc-500 font-mono">7 hari terakhir</div>
            </div>
            <TrendingUp className="size-4 text-emerald-400" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id={`g-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
              <XAxis dataKey="day" stroke="#71717a" style={{ fontSize: 11, fontFamily: "monospace" }} />
              <YAxis stroke="#71717a" style={{ fontSize: 11, fontFamily: "monospace" }} />
              <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #27272a", fontFamily: "monospace", fontSize: 12 }} />
              <Area type="monotone" dataKey="endpoints" stroke="#10b981" fill={`url(#g-${gradId})`} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="text-zinc-100 font-mono mb-1">Severity Distribution</div>
          <div className="text-xs text-zinc-500 font-mono mb-4">total {sevData.reduce((a, b) => a + b.count, 0)} findings</div>
          <div className="space-y-3 mt-2">
            {sevData.map((s) => {
              const max = Math.max(...sevData.map(x => x.count));
              const pct = (s.count / max) * 100;
              return (
                <div key={s.name}>
                  <div className="flex items-center justify-between text-xs font-mono mb-1">
                    <span className="text-zinc-400">{s.name}</span>
                    <span className="text-zinc-300">{s.count}</span>
                  </div>
                  <div className="h-2 rounded bg-zinc-950 overflow-hidden">
                    <div className="h-full rounded transition-all" style={{ width: `${pct}%`, background: s.fill }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {runningScan ? (
          <Card className="bg-zinc-900 border-zinc-800 p-4 col-span-2">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Zap className="size-4 text-emerald-400" />
                <div className="text-zinc-100 font-mono">Active Scan: {runningScan.targetName}</div>
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono">
                {runningScan.profile}
              </Badge>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <Progress value={runningScan.progress} className="h-2 bg-zinc-800" />
              <span className="text-xs font-mono text-zinc-400">{runningScan.progress}%</span>
            </div>
            <div className="space-y-1.5">
              {runningScan.steps.map((s, i) => (
                <div key={i} className="flex items-center justify-between text-xs font-mono py-1.5 px-2 rounded bg-zinc-950">
                  <div className="flex items-center gap-2">
                    {s.status === "done" && <span className="text-emerald-400">✓</span>}
                    {s.status === "running" && <span className="text-cyan-400 animate-pulse">▶</span>}
                    {s.status === "pending" && <span className="text-zinc-600">○</span>}
                    {s.status === "failed" && <span className="text-red-400">✗</span>}
                    <span className={s.status === "running" ? "text-cyan-400" : "text-zinc-400"}>{s.tool}</span>
                  </div>
                  <span className="text-zinc-500">{s.found > 0 ? `+${s.found}` : "—"}</span>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="bg-zinc-900 border-zinc-800 p-4 col-span-2 flex flex-col items-center justify-center text-center min-h-[300px]">
            <Zap className="size-10 text-zinc-700 mb-2" />
            <div className="text-zinc-300 font-mono">No active scan</div>
            <div className="text-xs text-zinc-500 font-mono mt-1">Buka Targets → klik Start Scan untuk mulai</div>
          </Card>
        )}

        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="size-4 text-zinc-400" />
            <div className="text-zinc-100 font-mono">Activity Feed</div>
          </div>
          <div className="space-y-2">
            {activityFeed.map((a) => (
              <div key={a.id} className="text-xs font-mono p-2 rounded bg-zinc-950 border-l-2 border-zinc-700"
                style={{ borderLeftColor: a.type === "critical" ? "#ef4444" : a.type === "warning" ? "#f97316" : a.type === "success" ? "#10b981" : "#3b82f6" }}>
                <div className="text-zinc-300">{a.text}</div>
                <div className="text-zinc-600 mt-0.5">{a.time}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="bg-zinc-900 border-zinc-800 p-4">
        <div className="text-zinc-100 font-mono mb-3">Top Targets ({targets.length})</div>
        <div className="space-y-2">
          {targets.length === 0 && <div className="text-xs font-mono text-zinc-500">no targets — buka menu Targets → Add Target</div>}
          {targets.map((t) => (
            <div key={t.id} className="flex items-center justify-between p-3 rounded bg-zinc-950 border border-zinc-800 hover:border-zinc-700">
              <div className="flex items-center gap-3">
                <div className={`size-2 rounded-full ${t.status === "active" ? "bg-emerald-400" : "bg-zinc-600"}`} />
                <div>
                  <div className="text-zinc-100 font-mono text-sm">{t.name}</div>
                  <div className="text-xs text-zinc-500 font-mono">{t.scope[0]} · {t.platform}</div>
                </div>
              </div>
              <div className="flex items-center gap-6 text-xs font-mono">
                <div><span className="text-zinc-500">subs</span> <span className="text-zinc-100">{t.stats.subdomains}</span></div>
                <div><span className="text-zinc-500">endpoints</span> <span className="text-zinc-100">{t.stats.endpoints.toLocaleString()}</span></div>
                <div><span className="text-zinc-500">findings</span> <span className="text-zinc-100">{t.stats.findings}</span></div>
                {t.stats.criticals > 0 && <Badge className="bg-red-500/10 text-red-400 border border-red-500/30">{t.stats.criticals} critical</Badge>}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
