import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Plus, Search, Play, MoreVertical, Globe, AlertTriangle, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "./ui/dialog";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useTargets, createScan } from "../lib/store";
import { useState } from "react";
import { toast } from "sonner";

export function Targets({ onOpen }: { onOpen: (id: string) => void }) {
  const { targets, loading, addTarget, removeTarget } = useTargets();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", platform: "HackerOne", scope: "", oos: "", consent: false });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");

  const filtered = targets.filter(t =>
    (statusFilter === "all" || t.status === statusFilter) &&
    (query === "" || t.name.toLowerCase().includes(query.toLowerCase()) || t.scope.join(",").includes(query))
  );

  const submit = async () => {
    if (!form.name || !form.scope || !form.consent) {
      toast.error("Lengkapi nama, scope, dan centang otorisasi");
      return;
    }
    try {
      await addTarget({
        name: form.name,
        platform: form.platform as any,
        scope: form.scope.split("\n").map(s => s.trim()).filter(Boolean),
        oos: form.oos.split("\n").map(s => s.trim()).filter(Boolean),
        tags: ["new"],
        status: "active",
      });
      toast.success(`Target "${form.name}" disimpan ke Supabase`);
      setForm({ name: "", platform: "HackerOne", scope: "", oos: "", consent: false });
      setOpen(false);
    } catch (e: any) {
      toast.error(`Gagal simpan: ${e.message}`);
    }
  };

  return (
    <div className="p-6 space-y-4 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-zinc-100 font-mono">$ targets --list</h1>
          <p className="text-sm text-zinc-500 font-mono mt-1">
            # {loading ? "loading from supabase..." : `${targets.length} target tersimpan · synced with Supabase`}
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">
              <Plus className="size-4 mr-1" /> Add Target
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
            <DialogHeader>
              <DialogTitle className="font-mono">Add New Target</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label className="font-mono text-xs text-zinc-400">Target Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="bg-zinc-950 border-zinc-800 font-mono mt-1" placeholder="e.g. Acme Corp" />
              </div>
              <div>
                <Label className="font-mono text-xs text-zinc-400">Platform</Label>
                <Select value={form.platform} onValueChange={(v) => setForm({ ...form, platform: v })}>
                  <SelectTrigger className="bg-zinc-950 border-zinc-800 font-mono mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                    <SelectItem value="HackerOne">HackerOne</SelectItem>
                    <SelectItem value="Bugcrowd">Bugcrowd</SelectItem>
                    <SelectItem value="Intigriti">Intigriti</SelectItem>
                    <SelectItem value="Private">Private</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-mono text-xs text-zinc-400">In-Scope Domains (1 per baris)</Label>
                <Textarea value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })}
                  className="bg-zinc-950 border-zinc-800 font-mono mt-1 h-20" placeholder="*.acme.com&#10;api.acme.com" />
              </div>
              <div>
                <Label className="font-mono text-xs text-zinc-400">Out-of-Scope Domains</Label>
                <Textarea value={form.oos} onChange={(e) => setForm({ ...form, oos: e.target.value })}
                  className="bg-zinc-950 border-zinc-800 font-mono mt-1 h-16" placeholder="blog.acme.com" />
              </div>
              <label className="flex items-start gap-2 p-3 rounded bg-amber-500/10 border border-amber-500/30 cursor-pointer">
                <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                  className="mt-0.5 accent-amber-400" />
                <div className="text-xs text-amber-300 font-mono">
                  Aku konfirmasi punya otorisasi untuk test target ini sesuai program rules. <AlertTriangle className="size-3 inline" />
                </div>
              </label>
            </div>
            <DialogFooter>
              <Button onClick={submit} className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">Create Target</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)}
            className="bg-zinc-900 border-zinc-800 pl-10 font-mono text-sm" placeholder="grep targets..." />
        </div>
        {(["all", "active", "paused"] as const).map(s => (
          <Button key={s} variant="outline" onClick={() => setStatusFilter(s)}
            className={`font-mono ${statusFilter === s ? "bg-zinc-800 text-emerald-400 border-emerald-500/30" : "border-zinc-800 bg-zinc-900 text-zinc-300"}`}>
            {s}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {filtered.map((t) => (
          <Card key={t.id} className="bg-zinc-900 border-zinc-800 p-5 hover:border-emerald-500/50 transition-colors cursor-pointer" onClick={() => onOpen(t.id)}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center border border-zinc-800">
                  <Globe className="size-5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-zinc-100 font-mono">{t.name}</div>
                  <div className="text-xs text-zinc-500 font-mono">{t.platform} · {t.createdAt}</div>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={async (e) => {
                e.stopPropagation();
                if (!confirm(`Delete target "${t.name}"?`)) return;
                try { await removeTarget(t.id); toast.success("Target dihapus dari Supabase"); }
                catch (err: any) { toast.error(`Gagal hapus: ${err.message}`); }
              }} className="text-zinc-500 hover:text-red-400">
                <Trash2 className="size-4" />
              </Button>
            </div>

            <div className="space-y-1 mb-3">
              {t.scope.map((s) => (
                <div key={s} className="text-xs font-mono text-emerald-400 bg-zinc-950 px-2 py-1 rounded inline-block mr-1">
                  {s}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 mb-4">
              {t.tags.map((tag) => (
                <Badge key={tag} className="bg-zinc-800 text-zinc-300 border-0 text-[10px] font-mono">{tag}</Badge>
              ))}
              <Badge className={`text-[10px] font-mono ${t.status === "active" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-zinc-800 text-zinc-400"}`}>
                {t.status}
              </Badge>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-3 border-t border-zinc-800">
              <div className="text-center">
                <div className="text-zinc-100 font-mono text-sm">{t.stats.subdomains}</div>
                <div className="text-[10px] text-zinc-500 font-mono">SUBS</div>
              </div>
              <div className="text-center">
                <div className="text-zinc-100 font-mono text-sm">{(t.stats.endpoints / 1000).toFixed(1)}k</div>
                <div className="text-[10px] text-zinc-500 font-mono">ENDPOINTS</div>
              </div>
              <div className="text-center">
                <div className="text-zinc-100 font-mono text-sm">{t.stats.findings}</div>
                <div className="text-[10px] text-zinc-500 font-mono">FINDINGS</div>
              </div>
              <div className="text-center">
                <div className={`font-mono text-sm ${t.stats.criticals > 0 ? "text-red-400" : "text-zinc-100"}`}>{t.stats.criticals}</div>
                <div className="text-[10px] text-zinc-500 font-mono">CRITICAL</div>
              </div>
            </div>

            <Button className="w-full mt-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-mono" onClick={async (e) => {
              e.stopPropagation();
              try {
                const scan = await createScan(t.id, "Quick Recon");
                toast.success(`Scan "${scan.profile}" started · cek menu Scans`);
              } catch (err: any) { toast.error(`Gagal start scan: ${err.message}`); }
            }}>
              <Play className="size-3.5 mr-2" /> Start Scan
            </Button>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="bg-zinc-900 border-zinc-800 p-12 text-center">
          <div className="text-zinc-500 font-mono">no targets match filter</div>
        </Card>
      )}
    </div>
  );
}
