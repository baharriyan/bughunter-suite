import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { Targets } from "./components/Targets";
import { TargetDetail } from "./components/TargetDetail";
import { Scans } from "./components/Scans";
import { Wordlists } from "./components/Wordlists";
import { Profiles } from "./components/Profiles";
import { Card } from "./components/ui/card";
import { FileText, Settings as SettingsIcon } from "lucide-react";
import { Toaster } from "./components/ui/sonner";

type Page = "dashboard" | "targets" | "scans" | "wordlists" | "profiles" | "reports" | "settings";

export default function App() {
  const [page, setPage] = useState<Page>("dashboard");
  const [openTargetId, setOpenTargetId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const renderPage = () => {
    if (page === "targets" && openTargetId) {
      return <TargetDetail id={openTargetId} onBack={() => setOpenTargetId(null)} />;
    }
    switch (page) {
      case "dashboard": return <Dashboard />;
      case "targets": return <Targets onOpen={(id) => setOpenTargetId(id)} />;
      case "scans": return <Scans />;
      case "wordlists": return <Wordlists />;
      case "profiles": return <Profiles />;
      case "reports": return <PlaceholderPage icon={FileText} title="Reports" desc="Export-ready report dalam Markdown, PDF, JSON, CSV — per target atau per finding." />;
      case "settings": return <PlaceholderPage icon={SettingsIcon} title="Settings" desc="Manage profile, API keys (Shodan, VirusTotal), notification (Discord/Telegram), integration." />;
    }
  };

  return (
    <div className="size-full flex bg-zinc-950 text-zinc-100" style={{ fontFamily: "ui-monospace, 'Cascadia Code', 'Source Code Pro', monospace" }}>
      <Sidebar page={page} setPage={(p) => { setPage(p); setOpenTargetId(null); }} />
      <main className="flex-1 overflow-hidden">{renderPage()}</main>
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}

function PlaceholderPage({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-6 h-full">
      <div className="mb-4">
        <h1 className="text-zinc-100 font-mono">$ {title.toLowerCase()}</h1>
        <p className="text-sm text-zinc-500 font-mono mt-1"># module ready, coming in next iteration</p>
      </div>
      <Card className="bg-zinc-900 border-zinc-800 p-12 text-center">
        <Icon className="size-16 text-zinc-700 mx-auto mb-4" />
        <div className="text-zinc-300 font-mono text-lg">{title}</div>
        <div className="text-sm text-zinc-500 font-mono mt-2 max-w-md mx-auto">{desc}</div>
      </Card>
    </div>
  );
}
