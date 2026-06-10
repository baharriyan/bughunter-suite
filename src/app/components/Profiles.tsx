import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Zap, Search, Code, Shield, Plus, Play, Settings2, Trash2 } from "lucide-react";
import { profileTemplates } from "../lib/mockData";
import { useState } from "react";
import { WorkflowBuilder } from "./WorkflowBuilder";
import { useProfiles, deleteProfile, createScan, useTargets } from "../lib/store";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";

const icons: any = {
  "Quick Recon": Zap, "Deep Scan": Search, "API Hunt": Code,
  "JS Mining": Code, "Takeover Hunt": Shield,
};

export function Profiles() {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [runProfile, setRunProfile] = useState<{ name: string; steps: string[] } | null>(null);
  const { profiles, refresh } = useProfiles();
  const { targets } = useTargets();

  const handleRun = async (targetId: string) => {
    if (!runProfile) return;
    try {
      await createScan(targetId, runProfile.name, runProfile.steps);
      toast.success(`Scan "${runProfile.name}" started · cek menu Scans`);
      setRunProfile(null);
    } catch (e: any) {
      toast.error(`Gagal: ${e.message}`);
    }
  };

  return (
    <div className="p-6 space-y-4 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-zinc-100 font-mono">$ scan-profiles --list</h1>
          <p className="text-sm text-zinc-500 font-mono mt-1"># {profileTemplates.length} preset + {profiles.length} custom (Supabase)</p>
        </div>
        <Button onClick={() => setBuilderOpen(true)} className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">
          <Plus className="size-4 mr-1" /> Create Workflow
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {profileTemplates.map((p) => {
          const Icon = icons[p.name] || Zap;
          return (
            <Card key={p.id} className="bg-zinc-900 border-zinc-800 p-5 hover:border-emerald-500/30">
              <div className="flex items-start gap-3 mb-3">
                <div className="size-10 rounded bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center border border-zinc-800">
                  <Icon className="size-5 text-emerald-400" />
                </div>
                <div className="flex-1">
                  <div className="text-zinc-100 font-mono">{p.name}</div>
                  <div className="text-xs text-zinc-500 font-mono">est. {p.duration}</div>
                </div>
                <Badge className="bg-zinc-800 text-zinc-300 border-0 font-mono text-[10px]">PRESET</Badge>
              </div>
              <p className="text-xs text-zinc-400 mb-4">{p.description}</p>
              <div className="bg-zinc-950 rounded p-3 mb-4">
                <div className="text-[10px] font-mono text-zinc-500 mb-2"># pipeline</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {p.tools.map((t, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <div className="px-2 py-1 rounded bg-zinc-800 text-emerald-400 font-mono text-[10px]">{t}</div>
                      {i < p.tools.length - 1 && <span className="text-zinc-600">→</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setRunProfile({ name: p.name, steps: p.tools })}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-mono">
                  <Play className="size-3 mr-1" /> Run
                </Button>
                <Button variant="outline" className="border-zinc-800 bg-zinc-950 text-zinc-300 font-mono">
                  <Settings2 className="size-3" />
                </Button>
              </div>
            </Card>
          );
        })}

        {profiles.map((p) => (
          <Card key={p.id} className="bg-zinc-900 border-emerald-500/20 p-5 hover:border-emerald-500/40">
            <div className="flex items-start gap-3 mb-3">
              <div className="size-10 rounded bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center border border-zinc-800">
                <Settings2 className="size-5 text-purple-400" />
              </div>
              <div className="flex-1">
                <div className="text-zinc-100 font-mono">{p.name}</div>
                <div className="text-xs text-zinc-500 font-mono">custom · {p.createdAt}</div>
              </div>
              <Badge className="bg-purple-500/10 text-purple-400 border border-purple-500/30 font-mono text-[10px]">CUSTOM</Badge>
            </div>
            <p className="text-xs text-zinc-400 mb-4">{p.description}</p>
            <div className="bg-zinc-950 rounded p-3 mb-4">
              <div className="text-[10px] font-mono text-zinc-500 mb-2"># pipeline ({p.steps.length} steps)</div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {p.steps.map((t, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="px-2 py-1 rounded bg-zinc-800 text-purple-400 font-mono text-[10px]">{t}</div>
                    {i < p.steps.length - 1 && <span className="text-zinc-600">→</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setRunProfile({ name: p.name, steps: p.steps })}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">
                <Play className="size-3 mr-1" /> Run
              </Button>
              <Button variant="outline" onClick={async () => {
                if (!confirm(`Delete profile "${p.name}"?`)) return;
                try { await deleteProfile(p.id); toast.success("Profile dihapus"); }
                catch (e: any) { toast.error(e.message); }
              }} className="border-red-900 bg-red-950/30 text-red-400 font-mono">
                <Trash2 className="size-3" />
              </Button>
            </div>
          </Card>
        ))}

        <Card onClick={() => setBuilderOpen(true)} className="bg-zinc-900 border-zinc-800 border-dashed p-5 flex flex-col items-center justify-center text-center min-h-[280px] hover:border-emerald-500/50 cursor-pointer">
          <Plus className="size-8 text-zinc-700 mb-2" />
          <div className="text-zinc-300 font-mono">Custom Workflow</div>
          <div className="text-xs text-zinc-500 font-mono mt-1">Drag & drop tools<br/>buat pipeline custom</div>
        </Card>
      </div>

      {builderOpen && <WorkflowBuilder onClose={() => { setBuilderOpen(false); refresh(); }} />}

      <Dialog open={!!runProfile} onOpenChange={(o) => !o && setRunProfile(null)}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="font-mono">Run "{runProfile?.name}" on target</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-y-auto py-2">
            {targets.length === 0 && <div className="text-xs font-mono text-zinc-500">no targets — buat target dulu</div>}
            {targets.map((t) => (
              <button key={t.id} onClick={() => handleRun(t.id)}
                className="w-full text-left p-3 rounded bg-zinc-950 border border-zinc-800 hover:border-emerald-500/50 font-mono">
                <div className="text-zinc-100 text-sm">{t.name}</div>
                <div className="text-xs text-emerald-400 mt-1">{t.scope[0]}</div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
