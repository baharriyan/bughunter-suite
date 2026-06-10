import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { ArrowLeft, Globe, Play, Download, Filter, ExternalLink, Star, Search, Shield, FileText, Activity, Bug } from "lucide-react";
import { subdomains, endpoints, findings, type Endpoint } from "../lib/mockData";
import { useState } from "react";
import { EndpointPanel } from "./EndpointPanel";
import { useTargets } from "../lib/store";

const severityColor: any = {
  critical: "bg-red-500/10 text-red-400 border-red-500/30",
  high: "bg-orange-500/10 text-orange-400 border-orange-500/30",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  low: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  info: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
};

const statusColor = (s: number) => {
  if (s >= 200 && s < 300) return "text-emerald-400";
  if (s >= 300 && s < 400) return "text-cyan-400";
  if (s >= 400 && s < 500) return "text-amber-400";
  return "text-red-400";
};

export function TargetDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const { targets } = useTargets();
  const target = targets.find((t) => t.id === id) || targets[0];
  const [selectedEndpoint, setSelectedEndpoint] = useState<Endpoint | null>(null);

  return (
    <div className="p-6 space-y-4 overflow-y-auto h-full">
      <button onClick={onBack} className="text-xs text-zinc-500 hover:text-zinc-100 font-mono flex items-center gap-1">
        <ArrowLeft className="size-3" /> back to targets
      </button>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center border border-zinc-800">
            <Globe className="size-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-zinc-100 font-mono text-xl">{target.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              {target.scope.map((s) => (
                <Badge key={s} className="bg-zinc-800 text-emerald-400 border-0 font-mono text-xs">{s}</Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-zinc-800 bg-zinc-900 text-zinc-100 font-mono">
            <Download className="size-4 mr-1" /> Export
          </Button>
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono">
            <Play className="size-4 mr-1" /> New Scan
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="text-xs text-zinc-500 font-mono">SUBDOMAINS</div>
          <div className="text-2xl text-zinc-100 font-mono mt-1">{target.stats.subdomains}</div>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="text-xs text-zinc-500 font-mono">ENDPOINTS</div>
          <div className="text-2xl text-zinc-100 font-mono mt-1">{target.stats.endpoints.toLocaleString()}</div>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="text-xs text-zinc-500 font-mono">FINDINGS</div>
          <div className="text-2xl text-zinc-100 font-mono mt-1">{target.stats.findings}</div>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800 p-4">
          <div className="text-xs text-zinc-500 font-mono">CRITICAL</div>
          <div className="text-2xl text-red-400 font-mono mt-1">{target.stats.criticals}</div>
        </Card>
      </div>

      <Tabs defaultValue="endpoints" className="w-full">
        <TabsList className="bg-zinc-900 border border-zinc-800 font-mono">
          <TabsTrigger value="overview" className="data-[state=active]:bg-zinc-800"><Activity className="size-3.5 mr-1" />Overview</TabsTrigger>
          <TabsTrigger value="subdomains" className="data-[state=active]:bg-zinc-800"><Globe className="size-3.5 mr-1" />Subdomains</TabsTrigger>
          <TabsTrigger value="endpoints" className="data-[state=active]:bg-zinc-800"><Bug className="size-3.5 mr-1" />Endpoints</TabsTrigger>
          <TabsTrigger value="findings" className="data-[state=active]:bg-zinc-800"><Shield className="size-3.5 mr-1" />Findings</TabsTrigger>
          <TabsTrigger value="reports" className="data-[state=active]:bg-zinc-800"><FileText className="size-3.5 mr-1" />Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card className="bg-zinc-900 border-zinc-800 p-6">
            <div className="font-mono space-y-3">
              <div className="text-zinc-500 text-xs"># target info</div>
              <div className="text-sm"><span className="text-zinc-500">platform:</span> <span className="text-emerald-400">{target.platform}</span></div>
              <div className="text-sm"><span className="text-zinc-500">status:</span> <span className="text-emerald-400">{target.status}</span></div>
              <div className="text-sm"><span className="text-zinc-500">created:</span> <span className="text-zinc-300">{target.createdAt}</span></div>
              <div className="text-sm"><span className="text-zinc-500">tags:</span> <span className="text-zinc-300">[{target.tags.join(", ")}]</span></div>
              <div className="text-sm"><span className="text-zinc-500">in-scope:</span></div>
              {target.scope.map((s) => <div key={s} className="text-sm pl-4 text-emerald-400">+ {s}</div>)}
              <div className="text-sm"><span className="text-zinc-500">out-of-scope:</span></div>
              {target.oos.length === 0 ? <div className="text-sm pl-4 text-zinc-600">— none —</div> : target.oos.map((s) => <div key={s} className="text-sm pl-4 text-red-400">- {s}</div>)}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="subdomains">
          <Card className="bg-zinc-900 border-zinc-800">
            <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-500" />
                <Input className="bg-zinc-950 border-zinc-800 pl-9 h-8 font-mono text-xs" placeholder="filter subdomains..." />
              </div>
              <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-950 font-mono text-xs"><Filter className="size-3 mr-1" />Filter</Button>
            </div>
            <table className="w-full text-xs font-mono">
              <thead className="bg-zinc-950 text-zinc-500 border-b border-zinc-800">
                <tr>
                  <th className="text-left p-3">HOST</th>
                  <th className="text-left p-3">IP</th>
                  <th className="text-left p-3">STATUS</th>
                  <th className="text-left p-3">TITLE</th>
                  <th className="text-left p-3">TECH</th>
                  <th className="text-left p-3">FOUND</th>
                </tr>
              </thead>
              <tbody>
                {subdomains.map((s) => (
                  <tr key={s.id} className="border-b border-zinc-800 hover:bg-zinc-950">
                    <td className="p-3 text-emerald-400">{s.host}</td>
                    <td className="p-3 text-zinc-400">{s.ip}</td>
                    <td className={`p-3 ${statusColor(s.status)}`}>{s.status}</td>
                    <td className="p-3 text-zinc-300">{s.title}</td>
                    <td className="p-3"><div className="flex gap-1 flex-wrap">{s.tech.map(t => <Badge key={t} className="bg-zinc-800 text-zinc-300 border-0 text-[10px]">{t}</Badge>)}</div></td>
                    <td className="p-3 text-zinc-500">{s.discoveredAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>

        <TabsContent value="endpoints">
          <Card className="bg-zinc-900 border-zinc-800">
            <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-500" />
                <Input className="bg-zinc-950 border-zinc-800 pl-9 h-8 font-mono text-xs" placeholder="filter endpoints (url, status, tag)..." />
              </div>
              <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-950 font-mono text-xs"><Star className="size-3 mr-1" />Interesting only</Button>
              <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-950 font-mono text-xs"><Download className="size-3 mr-1" />Export</Button>
            </div>
            <div className="max-h-[500px] overflow-y-auto">
              <table className="w-full text-xs font-mono">
                <thead className="bg-zinc-950 text-zinc-500 border-b border-zinc-800 sticky top-0">
                  <tr>
                    <th className="text-left p-3 w-8"></th>
                    <th className="text-left p-3">METHOD</th>
                    <th className="text-left p-3">URL</th>
                    <th className="text-left p-3">STATUS</th>
                    <th className="text-left p-3">SIZE</th>
                    <th className="text-left p-3">SOURCE</th>
                    <th className="text-left p-3">TAGS</th>
                  </tr>
                </thead>
                <tbody>
                  {endpoints.map((e) => (
                    <tr key={e.id} onClick={() => setSelectedEndpoint(e)} className="border-b border-zinc-800 hover:bg-zinc-950 group cursor-pointer">
                      <td className="p-3">{e.interesting && <Star className="size-3 text-amber-400 fill-amber-400" />}</td>
                      <td className={`p-3 ${e.method === "POST" ? "text-orange-400" : e.method === "GET" ? "text-emerald-400" : "text-cyan-400"}`}>{e.method}</td>
                      <td className="p-3 text-zinc-300 max-w-md truncate group-hover:text-emerald-400">
                        <div className="flex items-center gap-1">
                          {e.url} <ExternalLink className="size-3 text-zinc-600 opacity-0 group-hover:opacity-100" />
                        </div>
                      </td>
                      <td className={`p-3 ${statusColor(e.status)}`}>{e.status}</td>
                      <td className="p-3 text-zinc-500">{e.length}</td>
                      <td className="p-3 text-zinc-400">{e.source}</td>
                      <td className="p-3"><div className="flex gap-1 flex-wrap">{e.tags.map(t => (
                        <Badge key={t} className={`border-0 text-[10px] ${t === "critical" || t === "leak" ? "bg-red-500/20 text-red-400" : t === "api" ? "bg-cyan-500/20 text-cyan-400" : "bg-zinc-800 text-zinc-300"}`}>{t}</Badge>
                      ))}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-3 border-t border-zinc-800 text-xs font-mono text-zinc-500 flex justify-between">
              <div>Showing {endpoints.length} of {target.stats.endpoints.toLocaleString()} endpoints</div>
              <div>Click row untuk detail · Right-click untuk bulk action</div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="findings">
          <div className="space-y-2">
            {findings.map((f) => (
              <Card key={f.id} className="bg-zinc-900 border-zinc-800 p-4 hover:border-zinc-700">
                <div className="flex items-start gap-3">
                  <Badge className={`${severityColor[f.severity]} border font-mono uppercase text-[10px]`}>{f.severity}</Badge>
                  <div className="flex-1">
                    <div className="text-zinc-100 font-mono">{f.title}</div>
                    <div className="text-xs text-emerald-400 font-mono mt-1">{f.url}</div>
                    <div className="text-xs text-zinc-400 mt-2">{f.description}</div>
                    <div className="flex items-center gap-3 mt-3 text-[10px] font-mono text-zinc-500">
                      <span>template: {f.template}</span>
                      <span>·</span>
                      <span>{f.discoveredAt}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-950 font-mono text-[10px]">Mark FP</Button>
                    <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-950 font-mono text-[10px]">Report</Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="reports">
          <Card className="bg-zinc-900 border-zinc-800 p-8 text-center">
            <FileText className="size-12 text-zinc-700 mx-auto mb-3" />
            <div className="text-zinc-300 font-mono">Generate Report</div>
            <div className="text-xs text-zinc-500 font-mono mt-1 mb-4">Export findings & endpoint discovery dalam berbagai format</div>
            <div className="flex justify-center gap-2">
              <Button variant="outline" className="border-zinc-800 bg-zinc-950 font-mono">Markdown</Button>
              <Button variant="outline" className="border-zinc-800 bg-zinc-950 font-mono">PDF</Button>
              <Button variant="outline" className="border-zinc-800 bg-zinc-950 font-mono">JSON</Button>
              <Button variant="outline" className="border-zinc-800 bg-zinc-950 font-mono">CSV</Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
      {selectedEndpoint && <EndpointPanel endpoint={selectedEndpoint} onClose={() => setSelectedEndpoint(null)} />}
    </div>
  );
}
