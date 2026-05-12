import { Link, useLocation } from "wouter";
import { useAuth } from "./auth-context";
import { 
  LayoutDashboard, 
  FileText, 
  ActivitySquare, 
  Bot, 
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/compliance", label: "Compliance", icon: FileText },
  { href: "/audit-log", label: "Audit Log", icon: ActivitySquare },
  { href: "/ai-health", label: "AI Health", icon: Bot },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { logout, user } = useAuth();
  const [location] = useLocation();

  const handleLogout = () => {
    logout();
  };

  const NavLinks = () => (
    <>
      <div className="space-y-1 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = location.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}>
              <span className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive 
                  ? "bg-primary text-primary-foreground" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}>
                <item.icon className="h-4 w-4" />
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card">
        <div className="p-4 border-b h-16 flex items-center">
          <h1 className="font-bold text-lg text-primary tracking-tight">GST Monitor</h1>
        </div>
        <div className="flex-1 px-3 py-2 overflow-y-auto">
          <NavLinks />
        </div>
        <div className="p-4 border-t space-y-4">
          <div className="flex flex-col">
            <span className="text-sm font-medium">{user?.name}</span>
            <span className="text-xs text-muted-foreground">{user?.email}</span>
          </div>
          <Button variant="outline" className="w-full justify-start text-muted-foreground" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header & Sidebar */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="md:hidden h-16 border-b bg-card flex items-center justify-between px-4">
          <h1 className="font-bold text-lg text-primary tracking-tight">GST Monitor</h1>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <div className="p-4 border-b h-16 flex items-center">
                <h1 className="font-bold text-lg text-primary tracking-tight">GST Monitor</h1>
              </div>
              <div className="px-3 py-2">
                <NavLinks />
              </div>
              <div className="absolute bottom-0 w-full p-4 border-t space-y-4 bg-card">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{user?.name}</span>
                  <span className="text-xs text-muted-foreground">{user?.email}</span>
                </div>
                <Button variant="outline" className="w-full justify-start" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
