import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { X, Copy, ExternalLink, Send, Star, Bug, Shield, AlertTriangle, Code } from "lucide-react";
import type { Endpoint } from "../lib/mockData";

const statusColor = (s: number) => {
  if (s >= 200 && s < 300) return "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
  if (s >= 300 && s < 400) return "text-cyan-400 bg-cyan-500/10 border-cyan-500/30";
  if (s >= 400 && s < 500) return "text-amber-400 bg-amber-500/10 border-amber-500/30";
  return "text-red-400 bg-red-500/10 border-red-500/30";
};

const mockResponse = (e: Endpoint) => {
  if (e.url.includes(".env")) {
    return `DB_HOST=prod-db-cluster.internal.acme.com
DB_USER=acme_prod
DB_PASSWORD=Sup3rS3cr3t!2026
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
JWT_SECRET=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
STRIPE_SECRET_KEY=sk_live_51HnX8K2eZvKYlo2C...
REDIS_URL=redis://acme-prod:6379`;
  }
  if (e.url.includes("actuator")) {
    return `{
  "activeProfiles": ["prod"],
  "propertySources": [
    {
      "name": "applicationConfig: [classpath:/application.yml]",
      "properties": {
        "spring.datasource.url": { "value": "jdbc:postgresql://db.internal:5432/acme" },
        "spring.datasource.password": { "value": "******" },
        "jwt.secret": { "value": "******" }
      }
    }
  ]
}`;
  }
  if (e.url.includes("graphql")) {
    return `{"data":{"__schema":{"types":[{"name":"User","fields":[...]},{"name":"Payment","fields":[...]}]}}}`;
  }
  if (e.status === 401) return `{"error":"Unauthorized","message":"Missing or invalid token"}`;
  if (e.status === 403) return `{"error":"Forbidden","message":"Insufficient permissions"}`;
  if (e.status === 200) return `{"status":"ok","data":{"id":1,"name":"sample"}}`;
  return `<html><body>404 Not Found</body></html>`;
};

const curlCmd = (e: Endpoint) => `curl -i -X ${e.method} '${e.url}' \\
  -H 'User-Agent: Mozilla/5.0' \\
  -H 'Accept: application/json'`;

export function EndpointPanel({ endpoint, onClose }: { endpoint: Endpoint; onClose: () => void }) {
  const response = mockResponse(endpoint);
  const isLeak = endpoint.tags.includes("leak") || endpoint.tags.includes("critical");

  return (
    <div className="fixed inset-y-0 right-0 w-[600px] bg-zinc-950 border-l border-zinc-800 z-40 flex flex-col shadow-2xl">
      <div className="p-4 border-b border-zinc-800">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <Badge className={`${endpoint.method === "POST" ? "bg-orange-500/10 text-orange-400 border-orange-500/30" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"} border font-mono text-[10px]`}>
                {endpoint.method}
              </Badge>
              <Badge className={`${statusColor(endpoint.status)} border font-mono text-[10px]`}>{endpoint.status}</Badge>
              <Badge className="bg-zinc-800 text-zinc-300 border-0 font-mono text-[10px]">{endpoint.length} B</Badge>
              {endpoint.interesting && <Star className="size-3.5 text-amber-400 fill-amber-400" />}
            </div>
            <div className="font-mono text-sm text-zinc-100 break-all">{endpoint.url}</div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-zinc-500 hover:text-zinc-100 shrink-0">
            <X className="size-4" />
          </Button>
        </div>

        {isLeak && (
          <div className="mt-3 p-2.5 rounded bg-red-500/10 border border-red-500/30 flex items-start gap-2">
            <AlertTriangle className="size-4 text-red-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-mono text-red-400">POTENSI SENSITIVE EXPOSURE</div>
              <div className="text-[10px] font-mono text-red-400/70 mt-0.5">Endpoint ini berpotensi leak credential / config. Verifikasi & report ASAP.</div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-mono text-xs h-7">
            <Send className="size-3 mr-1" /> Send to Fuzzer
          </Button>
          <Button size="sm" variant="outline" className="border-zinc-800 bg-zinc-900 text-zinc-300 font-mono text-xs h-7">
            <Bug className="size-3 mr-1" /> Nuclei Scan
          </Button>
          <Button size="sm" variant="outline" className="border-zinc-800 bg-zinc-900 text-zinc-300 font-mono text-xs h-7">
            <Shield className="size-3 mr-1" /> Export Burp
          </Button>
          <Button size="sm" variant="outline" className="border-zinc-800 bg-zinc-900 text-zinc-300 font-mono text-xs h-7">
            <ExternalLink className="size-3 mr-1" /> Open
          </Button>
        </div>
      </div>

      <Tabs defaultValue="response" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="bg-zinc-900 border-b border-zinc-800 rounded-none w-full justify-start font-mono">
          <TabsTrigger value="request" className="data-[state=active]:bg-zinc-950 font-mono text-xs">Request</TabsTrigger>
          <TabsTrigger value="response" className="data-[state=active]:bg-zinc-950 font-mono text-xs">Response</TabsTrigger>
          <TabsTrigger value="curl" className="data-[state=active]:bg-zinc-950 font-mono text-xs">cURL</TabsTrigger>
          <TabsTrigger value="params" className="data-[state=active]:bg-zinc-950 font-mono text-xs">Params</TabsTrigger>
          <TabsTrigger value="notes" className="data-[state=active]:bg-zinc-950 font-mono text-xs">Notes</TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          <TabsContent value="request" className="m-0 p-4">
            <div className="text-xs font-mono text-zinc-500 mb-2"># raw request</div>
            <pre className="bg-zinc-900 border border-zinc-800 rounded p-3 text-xs font-mono text-zinc-300 whitespace-pre-wrap">
{`${endpoint.method} ${new URL(endpoint.url).pathname} HTTP/1.1
Host: ${new URL(endpoint.url).host}
User-Agent: Mozilla/5.0 (BugHunter/1.0)
Accept: */*
Accept-Encoding: gzip, deflate
Connection: close`}
            </pre>
          </TabsContent>

          <TabsContent value="response" className="m-0 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-mono text-zinc-500"># response body ({endpoint.contentType})</div>
              <Button variant="ghost" size="sm" className="text-zinc-500 hover:text-zinc-100 font-mono text-xs h-6">
                <Copy className="size-3 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded p-3 mb-3">
              <div className="text-xs font-mono text-zinc-500 mb-1">HTTP/1.1 {endpoint.status}</div>
              <div className="text-xs font-mono text-zinc-500">Content-Type: {endpoint.contentType}</div>
              <div className="text-xs font-mono text-zinc-500">Content-Length: {endpoint.length}</div>
              <div className="text-xs font-mono text-zinc-500">Server: nginx/1.21.6</div>
            </div>
            <pre className={`border rounded p-3 text-xs font-mono whitespace-pre-wrap break-all ${
              isLeak ? "bg-red-950/20 border-red-500/30 text-red-300" : "bg-zinc-900 border-zinc-800 text-zinc-300"
            }`}>
              {response}
            </pre>
          </TabsContent>

          <TabsContent value="curl" className="m-0 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-mono text-zinc-500"># reproducible</div>
              <Button variant="ghost" size="sm" className="text-zinc-500 hover:text-zinc-100 font-mono text-xs h-6">
                <Copy className="size-3 mr-1" /> Copy
              </Button>
            </div>
            <pre className="bg-zinc-900 border border-zinc-800 rounded p-3 text-xs font-mono text-emerald-400 whitespace-pre-wrap">
              {curlCmd(endpoint)}
            </pre>
            <div className="text-xs font-mono text-zinc-500 mt-4 mb-2"># ffuf fuzz</div>
            <pre className="bg-zinc-900 border border-zinc-800 rounded p-3 text-xs font-mono text-cyan-400 whitespace-pre-wrap">
{`ffuf -u '${endpoint.url}?FUZZ=test' \\
  -w ~/wordlists/burp-parameter-names.txt \\
  -mc all -fs 0`}
            </pre>
            <div className="text-xs font-mono text-zinc-500 mt-4 mb-2"># nuclei</div>
            <pre className="bg-zinc-900 border border-zinc-800 rounded p-3 text-xs font-mono text-purple-400 whitespace-pre-wrap">
{`echo '${endpoint.url}' | nuclei -severity critical,high -tags exposure`}
            </pre>
          </TabsContent>

          <TabsContent value="params" className="m-0 p-4">
            <div className="text-xs font-mono text-zinc-500 mb-3"># discovered parameters (via arjun)</div>
            <div className="space-y-1">
              {["user_id", "debug", "admin", "redirect_uri", "callback", "token", "next", "format"].map(p => (
                <div key={p} className="flex items-center justify-between p-2 rounded bg-zinc-900 border border-zinc-800 font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <Code className="size-3 text-cyan-400" />
                    <span className="text-zinc-100">{p}</span>
                  </div>
                  <Badge className="bg-zinc-800 text-zinc-400 border-0 text-[10px]">reflected</Badge>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="notes" className="m-0 p-4">
            <div className="text-xs font-mono text-zinc-500 mb-2"># your notes</div>
            <textarea
              defaultValue={isLeak ? "TODO: validate credentials, check if still active. Submit P1 ASAP." : ""}
              className="w-full h-40 bg-zinc-900 border border-zinc-800 rounded p-3 text-xs font-mono text-zinc-100 focus:outline-none focus:border-emerald-500/50"
              placeholder="Catatan investigasi, POC steps, dll..." />
            <div className="text-xs font-mono text-zinc-500 mt-4 mb-2"># tags</div>
            <div className="flex flex-wrap gap-1">
              {endpoint.tags.map(t => (
                <Badge key={t} className="bg-zinc-800 text-zinc-300 border-0 font-mono text-[10px]">{t} <X className="size-2.5 ml-1 cursor-pointer" /></Badge>
              ))}
              <Button variant="outline" size="sm" className="h-5 px-2 border-zinc-800 bg-zinc-950 font-mono text-[10px]">+ tag</Button>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
