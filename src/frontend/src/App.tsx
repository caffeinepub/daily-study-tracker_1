import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  useRouterState,
} from "@tanstack/react-router";
import {
  BookMarked,
  BookOpen,
  Clock,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  User,
  Users2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useAllSessions } from "./hooks/useQueries";
import DashboardPage from "./pages/DashboardPage";
import GroupsPage from "./pages/GroupsPage";
import HistoryPage from "./pages/HistoryPage";
import LoginPage from "./pages/LoginPage";
import SubjectsPage from "./pages/SubjectsPage";
import { isActiveSession } from "./utils/time";

// ── Active Session Context ─────────────────────────────────
function SessionIndicator() {
  const { data: sessions = [] } = useAllSessions();
  const active = sessions.find(isActiveSession);
  if (!active) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full bg-session-green/15 text-session-green border border-session-green/30">
      <span
        className="w-1.5 h-1.5 rounded-full bg-session-green animate-pulse-dot"
        style={{ boxShadow: "0 0 6px oklch(0.72 0.2 145)" }}
      />
      Live
    </span>
  );
}

// ── Sidebar ───────────────────────────────────────────────
const navLinks = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/subjects", label: "Subjects", icon: BookMarked },
  { to: "/history", label: "History", icon: Clock },
  { to: "/groups", label: "Groups", icon: Users2 },
];

function NavLink({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const routerState = useRouterState();
  const isActive = routerState.location.pathname === to;

  return (
    <Link to={to} data-ocid={`nav.${label.toLowerCase()}.link`}>
      <motion.div
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
          isActive
            ? "bg-primary/15 text-primary border border-primary/25"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        }`}
        whileHover={{ x: 2 }}
        whileTap={{ scale: 0.97 }}
      >
        <Icon
          className={`w-4 h-4 ${isActive ? "text-primary" : "text-muted-foreground"}`}
        />
        {label}
      </motion.div>
    </Link>
  );
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { identity, clear, isInitializing } = useInternetIdentity();
  const principal = identity?.getPrincipal().toString();
  const shortPrincipal = principal
    ? `${principal.slice(0, 5)}...${principal.slice(-4)}`
    : null;

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={onClose}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          role="presentation"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 flex flex-col
          bg-sidebar border-r border-sidebar-border
          transform transition-transform duration-300 ease-in-out
          md:translate-x-0 md:static md:z-auto
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                background: "oklch(0.78 0.155 65 / 0.15)",
                border: "1px solid oklch(0.78 0.155 65 / 0.3)",
              }}
            >
              <BookOpen className="w-4 h-4 text-primary" />
            </div>
            <span className="font-display font-bold text-base text-sidebar-foreground tracking-tight">
              StudyTrack
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="md:hidden text-muted-foreground hover:text-foreground p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Session status */}
        <div className="px-4 py-3">
          <SessionIndicator />
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-1">
          {navLinks.map((link) => (
            <NavLink key={link.to} {...link} />
          ))}
        </nav>

        {/* User */}
        <div className="px-4 py-4 border-t border-sidebar-border">
          {!isInitializing && identity && (
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground font-mono truncate">
                {shortPrincipal}
              </span>
            </div>
          )}
          {!isInitializing && identity && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
              onClick={() => clear()}
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </Button>
          )}
        </div>
      </aside>
    </>
  );
}

// ── Layout ────────────────────────────────────────────────
function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { identity, isInitializing } = useInternetIdentity();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{
              background: "oklch(0.78 0.155 65 / 0.15)",
              border: "1px solid oklch(0.78 0.155 65 / 0.3)",
            }}
          >
            <BookOpen className="w-6 h-6 text-primary" />
          </div>
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-primary/60"
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 0.8,
                  repeat: Number.POSITIVE_INFINITY,
                  delay: i * 0.15,
                }}
              />
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  if (!identity) {
    return <LoginPage />;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="font-display font-bold text-sm">StudyTrack</span>
          </div>
          <div className="ml-auto">
            <SessionIndicator />
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// ── Routes ────────────────────────────────────────────────
const rootRoute = createRootRoute({ component: AppLayout });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: DashboardPage,
});

const subjectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/subjects",
  component: SubjectsPage,
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: HistoryPage,
});

const groupsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/groups",
  component: GroupsPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  subjectsRoute,
  historyRoute,
  groupsRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster richColors position="top-right" />
    </>
  );
}
