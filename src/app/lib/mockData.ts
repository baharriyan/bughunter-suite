export type Target = {
  id: string;
  name: string;
  scope: string[];
  oos: string[];
  tags: string[];
  status: "active" | "paused" | "archived";
  platform: "HackerOne" | "Bugcrowd" | "Intigriti" | "Private";
  createdAt: string;
  stats: { subdomains: number; endpoints: number; findings: number; criticals: number };
};

export type Subdomain = {
  id: string;
  host: string;
  ip: string;
  status: number;
  tech: string[];
  title: string;
  discoveredAt: string;
};

export type Endpoint = {
  id: string;
  url: string;
  method: string;
  status: number;
  length: number;
  contentType: string;
  source: string;
  tags: string[];
  interesting?: boolean;
};

export type Finding = {
  id: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  title: string;
  url: string;
  template: string;
  description: string;
  discoveredAt: string;
  fp?: boolean;
};

export type Scan = {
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

export const targets: Target[] = [
  {
    id: "t1", name: "Acme Corp", scope: ["*.acme.com", "*.acmecdn.io"], oos: ["blog.acme.com"],
    tags: ["public", "high-paying"], status: "active", platform: "HackerOne", createdAt: "2026-05-12",
    stats: { subdomains: 247, endpoints: 8453, findings: 14, criticals: 2 }
  },
  {
    id: "t2", name: "FinBank API", scope: ["api.finbank.id", "*.finbank.id"], oos: [],
    tags: ["private", "api-focus"], status: "active", platform: "Private", createdAt: "2026-05-28",
    stats: { subdomains: 38, endpoints: 1247, findings: 7, criticals: 1 }
  },
  {
    id: "t3", name: "ShopMart", scope: ["*.shopmart.com"], oos: ["staging.shopmart.com"],
    tags: ["public"], status: "active", platform: "Bugcrowd", createdAt: "2026-04-03",
    stats: { subdomains: 512, endpoints: 15832, findings: 23, criticals: 0 }
  },
  {
    id: "t4", name: "MediHealth", scope: ["*.medihealth.co"], oos: [],
    tags: ["private", "vdp"], status: "paused", platform: "Intigriti", createdAt: "2026-03-15",
    stats: { subdomains: 89, endpoints: 3201, findings: 5, criticals: 0 }
  },
];

export const subdomains: Subdomain[] = [
  { id: "s1", host: "api.acme.com", ip: "104.21.45.12", status: 200, tech: ["Cloudflare", "Nginx", "Node.js"], title: "Acme API Gateway", discoveredAt: "2 jam lalu" },
  { id: "s2", host: "admin.acme.com", ip: "172.67.198.5", status: 403, tech: ["Cloudflare", "Apache"], title: "Forbidden", discoveredAt: "2 jam lalu" },
  { id: "s3", host: "dev.acme.com", ip: "192.168.4.21", status: 200, tech: ["Nginx", "Laravel"], title: "Dev Environment", discoveredAt: "2 jam lalu" },
  { id: "s4", host: "staging-api.acme.com", ip: "104.21.45.13", status: 401, tech: ["Nginx", "Express"], title: "Unauthorized", discoveredAt: "2 jam lalu" },
  { id: "s5", host: "graphql.acme.com", ip: "104.21.45.14", status: 200, tech: ["Apollo", "Node.js"], title: "GraphQL Playground", discoveredAt: "1 jam lalu" },
  { id: "s6", host: "internal.acme.com", ip: "10.0.0.5", status: 200, tech: ["Spring Boot"], title: "Internal Tools", discoveredAt: "1 jam lalu" },
  { id: "s7", host: "files.acme.com", ip: "104.21.45.15", status: 200, tech: ["S3", "CloudFront"], title: "File Storage", discoveredAt: "30 menit lalu" },
  { id: "s8", host: "jenkins.acme.com", ip: "104.21.45.16", status: 200, tech: ["Jenkins"], title: "Jenkins Dashboard", discoveredAt: "15 menit lalu" },
];

export const endpoints: Endpoint[] = [
  { id: "e1", url: "https://api.acme.com/v1/users/me", method: "GET", status: 401, length: 124, contentType: "application/json", source: "katana", tags: ["api"], interesting: true },
  { id: "e2", url: "https://api.acme.com/v1/admin/users", method: "GET", status: 403, length: 89, contentType: "application/json", source: "ffuf", tags: ["api", "admin"], interesting: true },
  { id: "e3", url: "https://api.acme.com/.env", method: "GET", status: 200, length: 1247, contentType: "text/plain", source: "ffuf", tags: ["leak", "critical"], interesting: true },
  { id: "e4", url: "https://api.acme.com/swagger-ui.html", method: "GET", status: 200, length: 5421, contentType: "text/html", source: "kiterunner", tags: ["api-docs"], interesting: true },
  { id: "e5", url: "https://api.acme.com/graphql", method: "POST", status: 200, length: 234, contentType: "application/json", source: "katana", tags: ["graphql"] },
  { id: "e6", url: "https://api.acme.com/actuator/env", method: "GET", status: 200, length: 8932, contentType: "application/json", source: "nuclei", tags: ["leak", "spring"], interesting: true },
  { id: "e7", url: "https://admin.acme.com/login", method: "GET", status: 200, length: 4523, contentType: "text/html", source: "ffuf", tags: ["auth"] },
  { id: "e8", url: "https://api.acme.com/v1/files/upload", method: "POST", status: 401, length: 67, contentType: "application/json", source: "xnLinkFinder", tags: ["upload"], interesting: true },
  { id: "e9", url: "https://dev.acme.com/.git/config", method: "GET", status: 200, length: 312, contentType: "text/plain", source: "ffuf", tags: ["leak", "git"], interesting: true },
  { id: "e10", url: "https://api.acme.com/v1/payments/process", method: "POST", status: 401, length: 78, contentType: "application/json", source: "gau", tags: ["api", "payment"], interesting: true },
  { id: "e11", url: "https://api.acme.com/static/js/main.bundle.js", method: "GET", status: 200, length: 234521, contentType: "application/javascript", source: "katana", tags: ["js"] },
  { id: "e12", url: "https://api.acme.com/v1/internal/debug", method: "GET", status: 200, length: 1832, contentType: "application/json", source: "arjun", tags: ["debug"], interesting: true },
  { id: "e13", url: "https://api.acme.com/backup.sql", method: "GET", status: 200, length: 5832012, contentType: "application/sql", source: "ffuf", tags: ["leak", "critical"], interesting: true },
  { id: "e14", url: "https://jenkins.acme.com/script", method: "GET", status: 200, length: 3201, contentType: "text/html", source: "nuclei", tags: ["rce-potential"], interesting: true },
];

export const findings: Finding[] = [
  { id: "f1", severity: "critical", title: "Exposed .env file containing AWS credentials", url: "https://api.acme.com/.env", template: "exposures/configs/exposed-env", description: "Direct access to .env file leaking AWS_ACCESS_KEY_ID and DATABASE_URL", discoveredAt: "1 jam lalu" },
  { id: "f2", severity: "critical", title: "Spring Boot Actuator /env exposed", url: "https://api.acme.com/actuator/env", template: "exposures/configs/spring-actuator", description: "Spring Boot actuator endpoint exposing environment variables and secrets", discoveredAt: "1 jam lalu" },
  { id: "f3", severity: "high", title: "Git repository exposed", url: "https://dev.acme.com/.git/config", template: "exposures/configs/git-config", description: "Full .git directory accessible, allows full source code disclosure", discoveredAt: "45 menit lalu" },
  { id: "f4", severity: "high", title: "Jenkins script console accessible", url: "https://jenkins.acme.com/script", template: "exposures/panels/jenkins-script", description: "Jenkins Groovy script console potentially leads to RCE", discoveredAt: "30 menit lalu" },
  { id: "f5", severity: "medium", title: "GraphQL introspection enabled", url: "https://api.acme.com/graphql", template: "misconfiguration/graphql-introspection", description: "GraphQL introspection query is enabled in production", discoveredAt: "30 menit lalu" },
  { id: "f6", severity: "medium", title: "Swagger UI exposed in production", url: "https://api.acme.com/swagger-ui.html", template: "exposures/apis/swagger-api", description: "API documentation exposed publicly", discoveredAt: "25 menit lalu" },
  { id: "f7", severity: "low", title: "Missing security headers", url: "https://api.acme.com", template: "misconfiguration/http-missing-security-headers", description: "X-Frame-Options, CSP headers not set", discoveredAt: "20 menit lalu" },
];

export const scans: Scan[] = [
  {
    id: "sc1", targetId: "t1", targetName: "Acme Corp", profile: "Deep Scan", status: "running",
    progress: 67, startedAt: "10:23", duration: "12m 34s",
    steps: [
      { tool: "subfinder", status: "done", found: 247 },
      { tool: "httpx", status: "done", found: 198 },
      { tool: "katana", status: "done", found: 5432 },
      { tool: "gau + waybackurls", status: "done", found: 2871 },
      { tool: "ffuf (dirbust)", status: "running", found: 142 },
      { tool: "arjun (params)", status: "pending", found: 0 },
      { tool: "nuclei", status: "pending", found: 0 },
    ]
  },
  {
    id: "sc2", targetId: "t2", targetName: "FinBank API", profile: "API Hunt", status: "completed",
    progress: 100, startedAt: "09:15", duration: "8m 12s",
    steps: [
      { tool: "subfinder", status: "done", found: 38 },
      { tool: "httpx", status: "done", found: 32 },
      { tool: "kiterunner", status: "done", found: 487 },
      { tool: "arjun", status: "done", found: 73 },
      { tool: "nuclei (api)", status: "done", found: 7 },
    ]
  },
  {
    id: "sc3", targetId: "t3", targetName: "ShopMart", profile: "Quick Recon", status: "queued",
    progress: 0, startedAt: "-", duration: "-",
    steps: [
      { tool: "subfinder", status: "pending", found: 0 },
      { tool: "httpx", status: "pending", found: 0 },
      { tool: "katana", status: "pending", found: 0 },
    ]
  },
];

export type Wordlist = {
  id: string;
  name: string;
  source: string;
  category: "dir" | "subdomain" | "api" | "params" | "files" | "fuzz";
  size: string;
  lines: number;
  url: string;
  installed: boolean;
  description: string;
};

export const wordlists: Wordlist[] = [
  // SecLists
  { id: "w1", name: "raft-large-directories.txt", source: "SecLists", category: "dir", size: "1.2 MB", lines: 87664, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/Web-Content/raft-large-directories.txt", installed: true, description: "Large directory wordlist dari real-world data" },
  { id: "w2", name: "raft-large-files.txt", source: "SecLists", category: "files", size: "528 KB", lines: 37413, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/Web-Content/raft-large-files.txt", installed: true, description: "Wordlist file names umum di web server" },
  { id: "w3", name: "common.txt", source: "SecLists", category: "dir", size: "59 KB", lines: 4727, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/Web-Content/common.txt", installed: true, description: "Common paths — wordlist starter cepat" },
  { id: "w4", name: "big.txt", source: "SecLists", category: "dir", size: "263 KB", lines: 20469, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/Web-Content/big.txt", installed: true, description: "Wordlist mid-size, balance speed vs coverage" },
  { id: "w5", name: "subdomains-top1million-110000.txt", source: "SecLists", category: "subdomain", size: "1.0 MB", lines: 114441, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/DNS/subdomains-top1million-110000.txt", installed: true, description: "Top 110k subdomain dari assetnote" },
  { id: "w6", name: "n0kovo_subdomains_huge.txt", source: "SecLists", category: "subdomain", size: "32 MB", lines: 3000000, url: "https://github.com/n0kovo/n0kovo_subdomains", installed: false, description: "Huge subdomain wordlist (3M entries)" },
  { id: "w7", name: "burp-parameter-names.txt", source: "SecLists", category: "params", size: "32 KB", lines: 2588, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/Web-Content/burp-parameter-names.txt", installed: true, description: "Parameter names dari Burp Suite" },
  { id: "w8", name: "api/objects.txt", source: "SecLists", category: "api", size: "12 KB", lines: 1024, url: "https://github.com/danielmiessler/SecLists/blob/master/Discovery/Web-Content/api/objects.txt", installed: true, description: "Common API object names" },
  // Assetnote
  { id: "w9", name: "httparchive_directories_1m_2024.txt", source: "Assetnote", category: "dir", size: "8.4 MB", lines: 1000000, url: "https://wordlists.assetnote.io/data/manual/httparchive_directories_1m_2024_05_28.txt", installed: true, description: "Top 1M directories dari HTTP Archive 2024 — top tier" },
  { id: "w10", name: "httparchive_apiroutes_2024.txt", source: "Assetnote", category: "api", size: "2.1 MB", lines: 245832, url: "https://wordlists.assetnote.io/data/manual/httparchive_apiroutes_2024_05_28.txt", installed: true, description: "API routes dari real-world scan — GOLD untuk API hunting" },
  { id: "w11", name: "httparchive_subdomains_2024.txt", source: "Assetnote", category: "subdomain", size: "5.2 MB", lines: 712483, url: "https://wordlists.assetnote.io/data/manual/httparchive_subdomains_2024_05_28.txt", installed: false, description: "Subdomain dari HTTP Archive" },
  { id: "w12", name: "kiterunner-routes-large.kite", source: "Assetnote", category: "api", size: "45 MB", lines: 980000, url: "https://wordlists.assetnote.io/data/kiterunner/routes-large.kite.tar.gz", installed: true, description: "Kiterunner format — buat content discovery API yang aware HTTP method & param" },
  { id: "w13", name: "swagger-wordlist.txt", source: "Assetnote", category: "api", size: "98 KB", lines: 8421, url: "https://wordlists.assetnote.io/data/manual/swagger.txt", installed: true, description: "Swagger/OpenAPI specific paths" },
  // OneListForAll
  { id: "w14", name: "onelistforallmicro.txt", source: "OneListForAll", category: "dir", size: "412 KB", lines: 31204, url: "https://github.com/six2dez/OneListForAll/blob/main/onelistforallmicro.txt", installed: true, description: "Compact gabungan wordlist terbaik — recommended default" },
  { id: "w15", name: "onelistforallshort.txt", source: "OneListForAll", category: "dir", size: "2.3 MB", lines: 178432, url: "https://github.com/six2dez/OneListForAll/blob/main/onelistforallshort.txt", installed: true, description: "Short version OneListForAll" },
  { id: "w16", name: "onelistforall.txt", source: "OneListForAll", category: "dir", size: "13 MB", lines: 1245832, url: "https://github.com/six2dez/OneListForAll/blob/main/onelistforall.txt", installed: false, description: "Full OneListForAll — paling lengkap" },
  // Bonus pro
  { id: "w17", name: "parameters.txt (arjun)", source: "arjun", category: "params", size: "234 KB", lines: 25892, url: "https://github.com/s0md3v/Arjun/blob/master/arjun/db/large.txt", installed: true, description: "Parameter wordlist dari Arjun project" },
  { id: "w18", name: "graphql-wordlist.txt", source: "graphql-wordlist", category: "api", size: "18 KB", lines: 1432, url: "https://github.com/Escape-Technologies/graphql-wordlist", installed: false, description: "GraphQL specific wordlist (query, mutation, types)" },
];

export const profileTemplates = [
  { id: "p1", name: "Quick Recon", description: "Subdomain enum + alive check + light crawl. Untuk recon awal cepat.", duration: "~5 min", tools: ["subfinder", "httpx", "katana"] },
  { id: "p2", name: "Deep Scan", description: "Full pipeline: recon → endpoint discovery → param → vuln scan", duration: "~25 min", tools: ["subfinder", "amass", "httpx", "katana", "gau", "ffuf", "arjun", "nuclei"] },
  { id: "p3", name: "API Hunt", description: "Khusus target API: kiterunner + swagger + graphql probe", duration: "~15 min", tools: ["httpx", "kiterunner", "nuclei (api templates)"] },
  { id: "p4", name: "JS Mining", description: "Extract endpoint, secret, & API key dari JS files", duration: "~10 min", tools: ["katana", "xnLinkFinder", "LinkFinder", "SecretFinder"] },
  { id: "p5", name: "Takeover Hunt", description: "Subdomain enum + takeover check + nuclei takeover templates", duration: "~8 min", tools: ["subfinder", "subjack", "nuclei (takeover)"] },
];

export const activityFeed = [
  { id: "a1", type: "critical", text: "Critical finding: .env exposed pada api.acme.com", time: "5 menit lalu" },
  { id: "a2", type: "info", text: "Scan Deep Scan untuk Acme Corp dimulai", time: "12 menit lalu" },
  { id: "a3", type: "success", text: "8 subdomain baru ditemukan di shopmart.com", time: "1 jam lalu" },
  { id: "a4", type: "warning", text: "Jenkins script console accessible — potensi RCE", time: "1 jam lalu" },
  { id: "a5", type: "info", text: "Wordlist Assetnote diperbarui (httparchive 2024)", time: "3 jam lalu" },
  { id: "a6", type: "success", text: "Scan FinBank API selesai — 7 finding ditemukan", time: "5 jam lalu" },
];
