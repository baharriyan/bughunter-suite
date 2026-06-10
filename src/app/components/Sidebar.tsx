import { LayoutDashboard, Target, Activity, FileText, BookOpen, Settings, Workflow, Shield, Bell } from "lucide-react";
import { Badge } from "./ui/badge";
import { useTargets, useScans } from "../lib/store";

type Page = "dashboard" | "targets" | "scans" | "wordlists" | "profiles" | "reports" | "settings";

export function Sidebar({ page, setPage }: { page: Page; setPage: (p: Page) => void }) {
  const { targets } = useTargets();
  const { scans } = useScans();
  const runningCount = scans.filter(s => s.status === "running").length;

  const nav = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "targets", label: "Targets", icon: Target, badge: targets.length > 0 ? String(targets.length) : undefined },
    { id: "scans", label: "Scans", icon: Activity, badge: runningCount > 0 ? String(runningCount) : undefined, badgeColor: "bg-emerald-500" },
    { id: "profiles", label: "Scan Profiles", icon: Workflow },
    { id: "wordlists", label: "Wordlists", icon: BookOpen, badge: "18" },
    { id: "reports", label: "Reports", icon: FileText },
    { id: "settings", label: "Settings", icon: Settings },
  ] as const;

  return (
    <aside className="w-60 bg-zinc-950 border-r border-zinc-800 flex flex-col h-screen">
      <div className="p-4 border-b border-zinc-800 flex items-center gap-2">
        <div className="size-8 rounded bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
          <Shield className="size-4 text-zinc-950" />
        </div>
        <div>
          <div className="text-zinc-100 font-mono tracking-tight">BugHunter</div>
          <div className="text-[10px] text-zinc-500 font-mono">SUITE v1.0</div>
        </div>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {nav.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id as Page)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-mono transition-colors ${
                active
                  ? "bg-zinc-800 text-emerald-400 border-l-2 border-emerald-400"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              }`}
            >
              <Icon className="size-4" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge && (
                <Badge className={`${(item as any).badgeColor || "bg-zinc-700"} text-zinc-100 text-[10px] px-1.5 py-0 h-4`}>
                  {item.badge}
                </Badge>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-zinc-800 space-y-2">
        <button className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs text-zinc-400 hover:bg-zinc-900">
          <Bell className="size-3.5" /> 3 notifikasi baru
        </button>
        <div className="px-3 py-2 bg-zinc-900 rounded text-[10px] font-mono text-zinc-500 space-y-1">
          <div className="flex items-center gap-1.5">
            <div className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>worker online · 4/4</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-1.5 rounded-full bg-cyan-400" />
            <span>supabase · connected</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
