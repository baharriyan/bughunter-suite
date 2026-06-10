import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Download, ExternalLink, Plus, Search, Check, RefreshCw, Github } from "lucide-react";
import { wordlists } from "../lib/mockData";
import { useState } from "react";

const categoryColor: any = {
  dir: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  subdomain: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  api: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  params: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  files: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  fuzz: "bg-pink-500/10 text-pink-400 border-pink-500/30",
};

const sourceColor: any = {
  SecLists: "bg-emerald-600",
  Assetnote: "bg-orange-600",
  OneListForAll: "bg-purple-600",
};

export function Wordlists() {
  const [filter, setFilter] = useState<string>("all");
  const filtered = filter === "all" ? wordlists : wordlists.filter(w => w.category === filter || w.source === filter);
  const installed = wordlists.filter(w => w.installed).length;
  const totalLines = wordlists.filter(w => w.installed).reduce((a, b) => a + b.lines, 0);

  return (
    <div className="p-6 space-y-4 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-zinc-100 font-mono">$ wordlists --list</h1>
          <p className="text-sm text-zinc-500 font-mono mt-1"># {installed}/{wordlists.length} installed · {(totalLines / 1_000_000).toFixed(2)}M total entries</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-zinc-800 bg-zinc-900 text-zinc-100 font-mono">
            <RefreshCw className="size-4 mr-1" /> Update All
          </Button>
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">
            <Plus className="size-4 mr-1" /> Custom Upload
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded bg-emerald-600/20 flex items-center justify-center">
              <Github className="size-5 text-emerald-400" />
            </div>
            <div className="flex-1">
              <div className="text-zinc-100 font-mono text-sm">SecLists</div>
              <div className="text-xs text-zinc-500 font-mono">danielmiessler/SecLists</div>
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono text-[10px]">8 lists</Badge>
          </div>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded bg-orange-600/20 flex items-center justify-center">
              <Github className="size-5 text-orange-400" />
            </div>
            <div className="flex-1">
              <div className="text-zinc-100 font-mono text-sm">Assetnote</div>
              <div className="text-xs text-zinc-500 font-mono">wordlists.assetnote.io</div>
            </div>
            <Badge className="bg-orange-500/10 text-orange-400 border border-orange-500/30 font-mono text-[10px]">5 lists</Badge>
          </div>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded bg-purple-600/20 flex items-center justify-center">
              <Github className="size-5 text-purple-400" />
            </div>
            <div className="flex-1">
              <div className="text-zinc-100 font-mono text-sm">OneListForAll</div>
              <div className="text-xs text-zinc-500 font-mono">six2dez/OneListForAll</div>
            </div>
            <Badge className="bg-purple-500/10 text-purple-400 border border-purple-500/30 font-mono text-[10px]">3 lists</Badge>
          </div>
        </Card>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
          <Input className="bg-zinc-900 border-zinc-800 pl-10 font-mono text-sm" placeholder="search wordlist..." />
        </div>
        {["all", "dir", "subdomain", "api", "params", "files"].map((c) => (
          <Button key={c} variant="outline" size="sm" onClick={() => setFilter(c)}
            className={`font-mono text-xs ${filter === c ? "bg-zinc-800 text-emerald-400 border-emerald-500/30" : "border-zinc-800 bg-zinc-900 text-zinc-300"}`}>
            {c}
          </Button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((w) => (
          <Card key={w.id} className="bg-zinc-900 border-zinc-800 p-4 hover:border-zinc-700">
            <div className="flex items-center gap-4">
              <div className={`size-2 rounded-full ${w.installed ? "bg-emerald-400" : "bg-zinc-600"}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-zinc-100 font-mono text-sm">{w.name}</div>
                  <Badge className={`${sourceColor[w.source] || "bg-zinc-700"} text-zinc-100 border-0 text-[10px] font-mono`}>{w.source}</Badge>
                  <Badge className={`${categoryColor[w.category]} border font-mono text-[10px] uppercase`}>{w.category}</Badge>
                </div>
                <div className="text-xs text-zinc-400 font-mono mt-1">{w.description}</div>
                <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-500 mt-1.5">
                  <span>{w.lines.toLocaleString()} lines</span>
                  <span>·</span>
                  <span>{w.size}</span>
                  <span>·</span>
                  <a href={w.url} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline flex items-center gap-1">
                    source <ExternalLink className="size-2.5" />
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {w.installed ? (
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono text-[10px]">
                    <Check className="size-3 mr-1" /> Installed
                  </Badge>
                ) : (
                  <Button size="sm" variant="outline" className="border-zinc-800 bg-zinc-950 text-zinc-300 font-mono text-xs">
                    <Download className="size-3 mr-1" /> Install
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="bg-zinc-950 border-zinc-800 p-4">
        <div className="text-xs font-mono text-zinc-500 mb-2"># cara pakai di ffuf</div>
        <pre className="text-xs font-mono text-emerald-400 overflow-x-auto">
{`ffuf -w ~/wordlists/assetnote/httparchive_directories_1m_2024.txt \\
     -u https://target.com/FUZZ \\
     -mc 200,301,302,403 -fc 404 -t 50`}
        </pre>
      </Card>
    </div>
  );
}
