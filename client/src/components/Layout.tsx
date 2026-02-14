import React from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Settings, 
  Database, 
  GitBranch, 
  Scale, 
  Download, 
  Menu,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useSustainability } from "@/lib/store";

interface LayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/assumptions", label: "Assumptions", icon: Settings },
  { href: "/baseline", label: "Baseline Entry", icon: Database },
  { href: "/scenarios", label: "Scenario Builder", icon: GitBranch },
  { href: "/compare", label: "Compare Analysis", icon: Scale },
  { href: "/export", label: "Export & Report", icon: Download },
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [location] = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const { assumptions } = useSustainability();

  const NavContent = () => (
    <div className="flex flex-col h-full py-4">
      <div className="px-6 mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-primary flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-primary text-primary-foreground flex items-center justify-center font-bold">S</div>
          SustainMod
        </h1>
        <p className="text-xs text-muted-foreground mt-1">Module Sustainability Tool</p>
        
        {assumptions.moduleCode && (
           <div className="mt-4 pt-4 border-t border-border/50">
             <div className="text-xs font-semibold text-foreground">{assumptions.moduleCode}</div>
             <div className="text-xs text-muted-foreground truncate">{assumptions.moduleTitle}</div>
           </div>
        )}
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <a
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors group",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                onClick={() => setIsSidebarOpen(false)}
              >
                <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                {item.label}
                {isActive && <ChevronRight className="w-4 h-4 ml-auto opacity-50" />}
              </a>
            </Link>
          );
        })}
      </nav>

      <div className="px-6 mt-auto">
        <div className="bg-muted/50 rounded-lg p-4 text-xs text-muted-foreground border border-border/50">
          <p className="font-medium mb-1">Session Active</p>
          <p>Data stored locally for this session.</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 border-r border-border bg-card/50 backdrop-blur-sm fixed inset-y-0 z-20">
        <NavContent />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden fixed top-4 left-4 z-50">
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64">
          <NavContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 min-h-screen flex flex-col">
        <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
          {children}
        </div>
      </main>
    </div>
  );
};
