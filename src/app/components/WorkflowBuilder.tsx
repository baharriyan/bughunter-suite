import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Globe, Search, Code, Shield, Bug, Zap, GripVertical, X, Plus, Save, Play, ArrowDown, Settings2 } from "lucide-react";
import { createProfile } from "../lib/store";
import { toast } from "sonner";

type ToolNode = {
  id: string;
  tool: string;
  category: string;
  icon: any;
  config?: Record<string, string>;
};

type Tool = {
  name: string;
  category: "recon" | "crawl" | "fuzz" | "vuln" | "param";
  icon: any;
  desc: string;
  defaultConfig?: Record<string, string>;
};

const toolLibrary: Tool[] = [
  { name: "subfinder", category: "recon", icon: Globe, desc: "Subdomain enumeration (passive)" },
  { name: "amass", category: "recon", icon: Globe, desc: "OWASP subdomain enum (active+passive)" },
  { name: "httpx", category: "recon", icon: Shield, desc: "HTTP probe & tech detection" },
  { name: "naabu", category: "recon", icon: Shield, desc: "Fast port scanner" },
  { name: "katana", category: "crawl", icon: Search, desc: "Next-gen web crawler", defaultConfig: { depth: "5", "js-crawl": "true" } },
  { name: "gau", category: "crawl", icon: Search, desc: "Get All URLs dari wayback/CC" },
  { name: "waybackurls", category: "crawl", icon: Search, desc: "URL dari Wayback Machine" },
  { name: "gospider", category: "crawl", icon: Search, desc: "Fast spider written in Go" },
  { name: "ffuf", category: "fuzz", icon: Bug, desc: "Fast web fuzzer", defaultConfig: { wordlist: "assetnote/httparchive_1m", threads: "50" } },
  { name: "feroxbuster", category: "fuzz", icon: Bug, desc: "Recursive content discovery" },
  { name: "kiterunner", category: "fuzz", icon: Code, desc: "API content discovery (method-aware)" },
  { name: "arjun", category: "param", icon: Code, desc: "HTTP parameter discovery" },
  { name: "x8", category: "param", icon: Code, desc: "Hidden param discovery (fast)" },
  { name: "xnLinkFinder", category: "crawl", icon: Code, desc: "Extract endpoint dari JS files" },
  { name: "SecretFinder", category: "vuln", icon: Shield, desc: "Find secret/API key di JS" },
  { name: "nuclei", category: "vuln", icon: Zap, desc: "Template-based vulnerability scanner", defaultConfig: { severity: "critical,high,medium", concurrency: "25" } },
  { name: "dalfox", category: "vuln", icon: Bug, desc: "XSS scanning & analysis" },
  { name: "subjack", category: "vuln", icon: Shield, desc: "Subdomain takeover checker" },
];

const categoryColor: any = {
  recon: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  crawl: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  fuzz: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  param: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  vuln: "bg-red-500/10 text-red-400 border-red-500/30",
};

export function WorkflowBuilder({ onClose }: { onClose: () => void }) {
  const [pipeline, setPipeline] = useState<ToolNode[]>([
    { id: "n1", tool: "subfinder", category: "recon", icon: Globe },
    { id: "n2", tool: "httpx", category: "recon", icon: Shield },
    { id: "n3", tool: "katana", category: "crawl", icon: Search, config: { depth: "5", "js-crawl": "true" } },
    { id: "n4", tool: "ffuf", category: "fuzz", icon: Bug, config: { wordlist: "assetnote/httparchive_1m", threads: "50" } },
    { id: "n5", tool: "nuclei", category: "vuln", icon: Zap, config: { severity: "critical,high,medium" } },
  ]);
  const [draggedTool, setDraggedTool] = useState<Tool | null>(null);
  const [draggedNodeIdx, setDraggedNodeIdx] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [workflowName, setWorkflowName] = useState("My Custom Recon");

  const filtered = filter === "all" ? toolLibrary : toolLibrary.filter(t => t.category === filter);
  const selectedNode = pipeline.find(p => p.id === selectedNodeId);

  const handleDropToPipeline = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTool) {
      const newNode: ToolNode = {
        id: `n${Date.now()}`,
        tool: draggedTool.name,
        category: draggedTool.category,
        icon: draggedTool.icon,
        config: draggedTool.defaultConfig ? { ...draggedTool.defaultConfig } : undefined,
      };
      setPipeline([...pipeline, newNode]);
      setDraggedTool(null);
    }
  };

  const handleReorder = (targetIdx: number) => {
    if (draggedNodeIdx === null || draggedNodeIdx === targetIdx) return;
    const next = [...pipeline];
    const [moved] = next.splice(draggedNodeIdx, 1);
    next.splice(targetIdx, 0, moved);
    setPipeline(next);
    setDraggedNodeIdx(null);
  };

  const removeNode = (id: string) => {
    setPipeline(pipeline.filter(p => p.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const updateConfig = (key: string, value: string) => {
    if (!selectedNode) return;
    setPipeline(pipeline.map(p => p.id === selectedNode.id ? { ...p, config: { ...p.config, [key]: value } } : p));
  };

  return (
    <div className="fixed inset-0 bg-zinc-950/90 backdrop-blur z-50 flex flex-col">
      <div className="border-b border-zinc-800 p-4 flex items-center justify-between bg-zinc-900">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-zinc-400">
            <X className="size-4 mr-1" /> Close
          </Button>
          <div className="h-6 w-px bg-zinc-800" />
          <Input value={workflowName} onChange={(e) => setWorkflowName(e.target.value)}
            className="bg-zinc-950 border-zinc-800 font-mono w-72" />
          <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono text-[10px]">
            {pipeline.length} steps
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={async () => {
            if (pipeline.length === 0) return toast.error("Pipeline kosong");
            try {
              await createProfile({
                name: workflowName,
                description: `Custom workflow · ${pipeline.length} steps`,
                steps: pipeline.map(p => p.tool),
              });
              toast.success(`Profile "${workflowName}" disimpan ke Supabase`);
              onClose();
            } catch (e: any) { toast.error(e.message); }
          }} className="border-zinc-800 bg-zinc-900 text-zinc-100 font-mono">
            <Save className="size-4 mr-1" /> Save Profile
          </Button>
          <Button onClick={async () => {
            if (pipeline.length === 0) return toast.error("Pipeline kosong");
            try {
              await createProfile({
                name: workflowName,
                description: `Custom workflow · ${pipeline.length} steps`,
                steps: pipeline.map(p => p.tool),
              });
              toast.success(`Saved · pilih target di Scan Profiles → Run`);
              onClose();
            } catch (e: any) { toast.error(e.message); }
          }} className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">
            <Play className="size-4 mr-1" /> Save & Run
          </Button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        {/* Tool Library */}
        <div className="col-span-3 border-r border-zinc-800 bg-zinc-900 flex flex-col">
          <div className="p-4 border-b border-zinc-800">
            <div className="text-zinc-100 font-mono text-sm mb-3"># tool library</div>
            <div className="flex flex-wrap gap-1">
              {["all", "recon", "crawl", "fuzz", "param", "vuln"].map(c => (
                <Button key={c} variant="outline" size="sm" onClick={() => setFilter(c)}
                  className={`font-mono text-[10px] h-6 px-2 ${filter === c ? "bg-zinc-800 text-emerald-400 border-emerald-500/30" : "border-zinc-800 bg-zinc-950 text-zinc-400"}`}>
                  {c}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {filtered.map(t => {
              const Icon = t.icon;
              return (
                <div key={t.name}
                  draggable
                  onDragStart={() => setDraggedTool(t)}
                  onDragEnd={() => setDraggedTool(null)}
                  className="p-2.5 rounded bg-zinc-950 border border-zinc-800 hover:border-emerald-500/30 cursor-grab active:cursor-grabbing">
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="size-3.5 text-zinc-400" />
                    <div className="text-zinc-100 font-mono text-xs">{t.name}</div>
                    <Badge className={`${categoryColor[t.category]} border font-mono text-[9px] ml-auto`}>{t.category}</Badge>
                  </div>
                  <div className="text-[10px] text-zinc-500 leading-relaxed">{t.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pipeline Canvas */}
        <div className="col-span-6 bg-zinc-950 overflow-y-auto p-6"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropToPipeline}>
          <div className="max-w-md mx-auto space-y-1">
            <div className="text-center text-xs font-mono text-zinc-500 mb-4">
              # drag tool dari kiri → drop di sini · klik node untuk config
            </div>
            <div className="bg-emerald-500/5 border border-emerald-500/30 rounded p-3 text-center font-mono text-xs text-emerald-400">
              ▶ START · target input
            </div>
            {pipeline.map((node, idx) => {
              const Icon = node.icon;
              return (
                <div key={node.id}>
                  <div className="flex justify-center my-1">
                    <ArrowDown className="size-3 text-zinc-700" />
                  </div>
                  <div
                    draggable
                    onDragStart={() => setDraggedNodeIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.stopPropagation(); handleReorder(idx); }}
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`p-3 rounded border bg-zinc-900 cursor-pointer group transition-all ${
                      selectedNodeId === node.id ? "border-emerald-500/60 ring-1 ring-emerald-500/20" : "border-zinc-800 hover:border-zinc-700"
                    }`}>
                    <div className="flex items-center gap-3">
                      <GripVertical className="size-4 text-zinc-600" />
                      <div className="size-8 rounded bg-zinc-950 flex items-center justify-center border border-zinc-800">
                        <Icon className="size-4 text-emerald-400" />
                      </div>
                      <div className="flex-1">
                        <div className="text-zinc-100 font-mono text-sm">{node.tool}</div>
                        {node.config && Object.keys(node.config).length > 0 && (
                          <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                            {Object.entries(node.config).map(([k, v]) => `${k}=${v}`).join(" · ")}
                          </div>
                        )}
                      </div>
                      <Badge className={`${categoryColor[node.category]} border font-mono text-[10px]`}>{node.category}</Badge>
                      <button onClick={(e) => { e.stopPropagation(); removeNode(node.id); }}
                        className="text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100">
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-center my-1">
              <ArrowDown className="size-3 text-zinc-700" />
            </div>
            <div className="bg-zinc-900 border border-dashed border-zinc-800 rounded p-3 text-center font-mono text-xs text-zinc-500">
              + drop tool di sini
            </div>
            <div className="flex justify-center my-1">
              <ArrowDown className="size-3 text-zinc-700" />
            </div>
            <div className="bg-cyan-500/5 border border-cyan-500/30 rounded p-3 text-center font-mono text-xs text-cyan-400">
              ■ END · output → database
            </div>
          </div>
        </div>

        {/* Config Panel */}
        <div className="col-span-3 border-l border-zinc-800 bg-zinc-900 overflow-y-auto">
          <div className="p-4 border-b border-zinc-800 flex items-center gap-2">
            <Settings2 className="size-4 text-zinc-400" />
            <div className="text-zinc-100 font-mono text-sm">node config</div>
          </div>
          {selectedNode ? (
            <div className="p-4 space-y-4">
              <div>
                <div className="text-xs font-mono text-zinc-500">tool</div>
                <div className="text-zinc-100 font-mono">{selectedNode.tool}</div>
              </div>
              <div>
                <div className="text-xs font-mono text-zinc-500 mb-2">parameters</div>
                {selectedNode.config && Object.keys(selectedNode.config).length > 0 ? (
                  Object.entries(selectedNode.config).map(([k, v]) => (
                    <div key={k} className="mb-2">
                      <label className="text-[10px] font-mono text-zinc-500">{k}</label>
                      <Input value={v} onChange={(e) => updateConfig(k, e.target.value)}
                        className="bg-zinc-950 border-zinc-800 font-mono text-xs h-8 mt-1" />
                    </div>
                  ))
                ) : (
                  <div className="text-xs font-mono text-zinc-600">no config — runs with defaults</div>
                )}
                <Button variant="outline" size="sm" className="w-full mt-2 border-zinc-800 bg-zinc-950 font-mono text-xs">
                  <Plus className="size-3 mr-1" /> Add param
                </Button>
              </div>
              <div>
                <div className="text-xs font-mono text-zinc-500 mb-2">conditional</div>
                <div className="p-2 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                  if previous.results &gt; 0 → run
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => removeNode(selectedNode.id)}
                className="w-full border-red-900 bg-red-950/30 text-red-400 font-mono text-xs">
                <X className="size-3 mr-1" /> Remove Node
              </Button>
            </div>
          ) : (
            <div className="p-8 text-center text-xs font-mono text-zinc-500">
              klik node di canvas<br/>untuk edit config
            </div>
          )}

          <div className="border-t border-zinc-800 p-4">
            <div className="text-xs font-mono text-zinc-500 mb-2"># schedule (cron)</div>
            <Input placeholder="0 */6 * * *" className="bg-zinc-950 border-zinc-800 font-mono text-xs h-8" />
            <div className="text-[10px] font-mono text-zinc-600 mt-1">every 6 hours · monitoring mode</div>
          </div>
        </div>
      </div>
    </div>
  );
}
