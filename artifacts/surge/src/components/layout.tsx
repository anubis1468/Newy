import { ReactNode, useState, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useAppContext } from "@/hooks/use-app-context";
import { 
  Search, MessageSquare, Mic, Image as ImageIcon, CalendarClock, 
  Settings, Folder, Book, HelpCircle, LogOut, Sparkles, Zap, Brain, Diamond,
  Plus, PanelLeftClose, PanelLeftOpen, ShieldAlert, Flag
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useListConversations, useGetTaskNotifications, getGetTaskNotificationsQueryKey, Conversation, useCreateCheckout } from "@workspace/api-client-react";
import { SettingsModal } from "./settings-modal";
import { motion, AnimatePresence } from "framer-motion";

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED_WIDTH = 72;

function AppLayoutInner({ children }: { children: ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { model, setModel, isPrivate, setIsPrivate } = useAppContext();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportingId, setReportingId] = useState<number | null>(null);
  const reportedRef = useRef<Set<number>>(new Set());

  const handleReport = async (convId: number) => {
    if (reportedRef.current.has(convId)) return;
    try {
      await fetch(`/api/conversations/${convId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reason: "User-submitted report" }),
      });
      reportedRef.current.add(convId);
    } finally {
      setReportingId(null);
    }
  };

  const { data: conversations } = useListConversations();
  const { data: notifications } = useGetTaskNotifications({ query: { queryKey: getGetTaskNotificationsQueryKey(), refetchInterval: 60000 } });
  const checkoutMutation = useCreateCheckout();

  const handleUpgrade = async () => {
    try {
      const res = await checkoutMutation.mutateAsync();
      window.location.href = res.url;
    } catch {
      /* Stripe not configured — open settings for manual upgrade */
      setIsSettingsOpen(true);
      setMenuOpen(false);
    }
  };

  const isFreePlan = user?.plan === "free";

  const navItems = [
    { icon: Search, label: "Search", path: "/search" },
    { icon: MessageSquare, label: "Chat", path: "/chat" },
    { icon: Mic, label: "Voice", path: "/voice" },
    { icon: ImageIcon, label: "Imagine", path: "/imagine" },
    { 
      icon: CalendarClock, 
      label: "Tasks", 
      path: "/tasks",
      badge: notifications?.count ? notifications.count : 0
    },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? SIDEBAR_WIDTH : SIDEBAR_COLLAPSED_WIDTH }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="flex-shrink-0 flex flex-col border-r border-border/50 bg-card z-20 relative"
      >
        <div className="flex items-center h-16 px-4 shrink-0 overflow-hidden">
          <div className="flex items-center gap-3 w-full">
            <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Surge" className="w-8 h-8 rounded-full shadow-lg" />
            <AnimatePresence>
              {isSidebarOpen && (
                <motion.span 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="font-bold text-lg tracking-tight whitespace-nowrap"
                >
                  Surge
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="px-3 py-4 shrink-0">
          <Link to="/chat" className={cn(
            "flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground font-medium transition-all hover:opacity-90 active:scale-[0.98] shadow-sm",
            isSidebarOpen ? "h-11 px-4" : "h-11 w-11 p-0 mx-auto"
          )}>
            <Plus className="w-5 h-5 shrink-0" />
            {isSidebarOpen && <span>New Chat</span>}
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 scrollbar-hide">
          {navItems.map((item) => (
            <Link 
              key={item.path} 
              to={item.path}
              className={cn(
                "flex items-center gap-3 rounded-lg transition-colors group relative",
                isSidebarOpen ? "px-3 py-2.5" : "justify-center p-3 mx-auto w-11 h-11",
                location.pathname.startsWith(item.path) ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
              title={!isSidebarOpen ? item.label : undefined}
            >
              <item.icon className={cn("w-5 h-5 shrink-0", location.pathname.startsWith(item.path) && "text-primary")} />
              {isSidebarOpen && <span className="truncate">{item.label}</span>}
              {(item.badge ?? 0) > 0 && (
                <span className={cn(
                  "absolute flex items-center justify-center bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full",
                  isSidebarOpen ? "right-2 top-1/2 -translate-y-1/2 min-w-5 h-5 px-1.5" : "top-1 right-1 w-4 h-4"
                )}>
                  {item.badge}
                </span>
              )}
            </Link>
          ))}

          {isSidebarOpen && (
            <div className="mt-6 mb-2">
              <h4 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Projects</h4>
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="flex items-center w-full px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-accent/50 hover:text-foreground transition-colors gap-3"
              >
                <Folder className="w-4 h-4 shrink-0 opacity-50" />
                <span className="truncate">New Project</span>
                <Plus className="w-3.5 h-3.5 ml-auto opacity-50" />
              </button>
            </div>
          )}

          {isSidebarOpen && conversations && conversations.length > 0 && (
            <div className="mt-4 mb-4">
              <h4 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recent</h4>
              <div className="space-y-0.5">
                {conversations.slice(0, 10).map((conv: Conversation) => (
                  <div key={conv.id} className="relative group/conv">
                    <Link 
                      to={`/chat/${conv.id}`}
                      className={cn(
                        "flex items-center w-full px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-accent/50 hover:text-foreground transition-colors group truncate pr-8",
                        location.pathname === `/chat/${conv.id}` && "bg-accent/50 text-foreground font-medium"
                      )}
                    >
                      <MessageSquare className="w-4 h-4 mr-3 shrink-0 opacity-50 group-hover:opacity-100" />
                      <span className="truncate">{conv.title}</span>
                    </Link>
                    <button
                      onClick={() => { setReportingId(conv.id); void handleReport(conv.id); }}
                      disabled={reportingId === conv.id || reportedRef.current.has(conv.id)}
                      title={reportedRef.current.has(conv.id) ? "Reported" : "Report conversation"}
                      className={cn(
                        "absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded opacity-0 group-hover/conv:opacity-100 transition-opacity",
                        reportedRef.current.has(conv.id) ? "text-amber-400" : "text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                      )}
                    >
                      <Flag className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Menu Area */}
        <div className="p-3 border-t border-border/50 shrink-0 relative">
          {menuOpen && (
            <div className="absolute bottom-full left-3 mb-2 w-[220px] bg-popover border border-border/50 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
              <button onClick={() => { setIsSettingsOpen(true); setMenuOpen(false); }} className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-accent transition-colors">
                <Settings className="w-4 h-4 mr-3 text-muted-foreground" /> Settings
              </button>
              <Link to="/admin" onClick={() => setMenuOpen(false)} className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-accent transition-colors text-violet-400">
                <ShieldAlert className="w-4 h-4 mr-3" /> Admin Panel
              </Link>
              <button className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-accent transition-colors">
                <Folder className="w-4 h-4 mr-3 text-muted-foreground" /> Files
              </button>
              <button className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-accent transition-colors">
                <Book className="w-4 h-4 mr-3 text-muted-foreground" /> Surgepedia
              </button>
              <button className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-accent transition-colors">
                <HelpCircle className="w-4 h-4 mr-3 text-muted-foreground" /> Help
              </button>
              {isFreePlan && (
                <div className="px-2 my-1">
                  <button
                    onClick={handleUpgrade}
                    disabled={checkoutMutation.isPending}
                    className="w-full flex items-center px-3 py-2 text-sm bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors font-medium disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    {checkoutMutation.isPending ? "Loading..." : "Upgrade to SuperSurge"}
                  </button>
                </div>
              )}
              <div className="h-px bg-border/50 my-1 mx-2" />
              <button onClick={() => logout()} className="w-full flex items-center px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors">
                <LogOut className="w-4 h-4 mr-3" /> Sign Out
              </button>
            </div>
          )}

          <button 
            onClick={() => setMenuOpen(!menuOpen)}
            className={cn(
              "flex items-center w-full gap-3 rounded-xl p-2 hover:bg-accent transition-colors",
              isSidebarOpen ? "justify-start" : "justify-center p-2 mx-auto w-11 h-11"
            )}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-accent to-muted flex items-center justify-center shrink-0 border border-border">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="Avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="text-sm font-semibold">{user?.displayName?.charAt(0).toUpperCase()}</span>
              )}
            </div>
            {isSidebarOpen && (
              <div className="flex-1 min-w-0 text-left">
                <div className="text-sm font-medium truncate">{user?.displayName}</div>
                <div className="text-xs text-muted-foreground truncate">{isFreePlan ? 'Free Plan' : 'SuperSurge'}</div>
              </div>
            )}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Top Bar */}
        <header className="h-16 flex-shrink-0 flex items-center justify-between px-4 border-b border-border/10 z-10 glass-panel border-x-0 border-t-0 rounded-none absolute top-0 left-0 right-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors"
            >
              {isSidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
            </button>
            
            {/* Model Selector Dropdown (Simplified) */}
            <div className="relative group">
              <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-accent transition-colors text-sm font-medium">
                {model === 'auto' && <><Zap className="w-4 h-4 text-yellow-400" /> Auto</>}
                {model === 'fast' && <><Sparkles className="w-4 h-4 text-blue-400" /> Fast</>}
                {model === 'expert' && <><Brain className="w-4 h-4 text-purple-400" /> Expert</>}
                {model === 'heavy' && <><Diamond className="w-4 h-4 text-indigo-400" /> Heavy</>}
              </button>
              
              <div className="absolute top-full left-0 mt-1 w-56 bg-popover border border-border/50 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="p-1 space-y-0.5">
                  <button onClick={() => setModel('auto')} className={cn("w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg hover:bg-accent transition-colors", model === 'auto' && "bg-accent/50")}>
                    <span className="flex items-center gap-2"><Zap className="w-4 h-4 text-yellow-400" /> Auto</span>
                  </button>
                  <button onClick={() => setModel('fast')} className={cn("w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg hover:bg-accent transition-colors", model === 'fast' && "bg-accent/50")}>
                    <span className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-blue-400" /> Fast</span>
                  </button>
                  
                  <button onClick={() => !isFreePlan && setModel('expert')} className={cn("w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors", model === 'expert' && "bg-accent/50", isFreePlan ? "opacity-50 cursor-not-allowed" : "hover:bg-accent")}>
                    <span className="flex items-center gap-2"><Brain className="w-4 h-4 text-purple-400" /> Expert</span>
                    {isFreePlan && <ShieldAlert className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  <button onClick={() => !isFreePlan && setModel('heavy')} className={cn("w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors", model === 'heavy' && "bg-accent/50", isFreePlan ? "opacity-50 cursor-not-allowed" : "hover:bg-accent")}>
                    <span className="flex items-center gap-2"><Diamond className="w-4 h-4 text-indigo-400" /> Heavy</span>
                    {isFreePlan && <ShieldAlert className="w-4 h-4 text-muted-foreground" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsPrivate(!isPrivate)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                isPrivate ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground hover:bg-accent"
              )}
            >
              {isPrivate ? 'Private Mode On' : 'Private'}
            </button>
          </div>
        </header>

        {/* Page Content area with padding for the absolute header */}
        <div className="flex-1 overflow-y-auto pt-16 relative">
          {children}
        </div>
      </main>

      <SettingsModal open={isSettingsOpen} onOpenChange={setIsSettingsOpen} />
    </div>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  return <AppLayoutInner>{children}</AppLayoutInner>;
}
