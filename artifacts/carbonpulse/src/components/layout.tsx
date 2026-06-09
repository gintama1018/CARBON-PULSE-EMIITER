import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  Activity,
  BarChart3,
  Globe2,
  Home,
  LogOut,
  Settings,
  Target,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/log", label: "Log Activity", icon: Activity },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/community", label: "Community", icon: Globe2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, setUser } = useAuth();

  if (!user) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2 text-primary font-bold text-xl">
            <Globe2 className="w-6 h-6" />
            <span>CarbonPulse</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="flex flex-col">
              <span className="text-sm font-medium truncate max-w-[120px]">
                {user.displayName || user.email}
              </span>
              <span className="text-xs text-muted-foreground uppercase">
                {user.region}
              </span>
            </div>
            <button
              onClick={() => setUser(null)}
              className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded-md hover:bg-muted"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-6 lg:p-10">{children}</div>
      </main>
    </div>
  );
}
