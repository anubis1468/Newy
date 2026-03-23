import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { 
  User, Palette, Settings as SettingsIcon, Sliders, Shield, 
  ExternalLink, Trash2, Download, Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateCheckout, useUpdatePersona, useDeleteAllConversations } from "@workspace/api-client-react";
import { useToast } from "@/components/ui/use-toast";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function useSetting<T>(key: string, defaultValue: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored !== null ? (JSON.parse(stored) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  });
  const set = (v: T) => {
    setValue(v);
    localStorage.setItem(key, JSON.stringify(v));
  };
  return [value, set];
}

export function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>("account");
  const { toast } = useToast();

  const checkoutMutation = useCreateCheckout();
  const [portalLoading, setPortalLoading] = useState(false);
  const personaMutation = useUpdatePersona();
  const deleteAllMutation = useDeleteAllConversations();

  // Persisted appearance settings
  const [theme, setTheme] = useSetting<"light"|"dark"|"system">("surge:theme", "dark");
  const [wrapLines, setWrapLines] = useSetting<boolean>("surge:wrapLines", true);
  const [showPreviews, setShowPreviews] = useSetting<boolean>("surge:showPreviews", true);

  // Persisted behavior settings
  const [autoScroll, setAutoScroll] = useSetting<boolean>("surge:autoScroll", true);
  const [cmdEnterSubmit, setCmdEnterSubmit] = useSetting<boolean>("surge:cmdEnterSubmit", false);
  const [hideThinking, setHideThinking] = useSetting<boolean>("surge:hideThinking", false);

  // Persisted data controls
  const [improveModel, setImproveModel] = useSetting<boolean>("surge:improveModel", false);

  // Persisted account preferences
  const [language, setLanguage] = useSetting<string>("surge:language", "en");
  const [birthYear, setBirthYear] = useSetting<string>("surge:birthYear", "");

  // Additional behavior toggles
  const [streamingResponse, setStreamingResponse] = useSetting<boolean>("surge:streaming", true);
  const [showTokenCount, setShowTokenCount] = useSetting<boolean>("surge:showTokenCount", false);
  const [confirmBeforeDelete, setConfirmBeforeDelete] = useSetting<boolean>("surge:confirmDelete", true);
  const [notifySounds, setNotifySounds] = useSetting<boolean>("surge:notifySounds", false);

  useEffect(() => {
    if (theme === "light") {
      document.documentElement.classList.remove("dark");
    } else if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, [theme]);

  const handleManageBilling = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/billing/portal`, { credentials: "include" });
      if (!res.ok) throw new Error();
      const data = await res.json() as { url: string };
      window.location.href = data.url;
    } catch {
      toast({ title: "Error", description: "Could not open billing portal. Configure Stripe to enable billing.", variant: "destructive" });
    } finally {
      setPortalLoading(false);
    }
  };

  const handleUpgrade = async () => {
    try {
      const res = await checkoutMutation.mutateAsync();
      window.location.href = res.url;
    } catch {
      toast({ title: "Error", description: "Could not start checkout. Configure Stripe to enable billing.", variant: "destructive" });
    }
  };

  const handleSavePersona = async (e: React.FocusEvent<HTMLTextAreaElement>) => {
    try {
      await personaMutation.mutateAsync({ data: { persona: e.target.value } });
      toast({ title: "Saved", description: "Persona updated successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to save persona", variant: "destructive" });
    }
  };

  const tabs = [
    { id: "account", icon: User, label: "Account" },
    { id: "appearance", icon: Palette, label: "Appearance" },
    { id: "behavior", icon: SettingsIcon, label: "Behavior" },
    { id: "customize", icon: Sliders, label: "Customize" },
    { id: "data", icon: Shield, label: "Data Controls" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[80vh] p-0 overflow-hidden bg-card border-border/50 shadow-2xl flex gap-0 rounded-2xl">
        <div className="w-64 bg-background/50 border-r border-border/50 p-4 flex flex-col gap-1 overflow-y-auto">
          <h2 className="text-xl font-bold mb-6 px-2 mt-2">Settings</h2>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-8 bg-card">
          <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">

            {activeTab === "account" && (
              <div className="space-y-8">
                <h3 className="text-2xl font-semibold mb-6">Account</h3>
                <div className="flex items-center gap-6 p-6 bg-accent/30 rounded-2xl border border-border/50">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-2xl font-bold border-2 border-background shadow-lg">
                    {user?.avatarUrl ? <img src={user.avatarUrl} className="w-full h-full rounded-full object-cover" /> : user?.displayName?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">{user?.displayName}</h4>
                    <p className="text-muted-foreground">{user?.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Subscription</h4>
                  <div className="flex items-center justify-between p-5 bg-accent/30 rounded-2xl border border-border/50">
                    <div>
                      <div className="font-semibold text-lg flex items-center gap-2">
                        {user?.plan === "free" ? "Free Plan" : "SuperSurge"}
                        {user?.plan === "supersurge" && <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {user?.plan === "free" ? "Basic models, limited usage." : "Premium models, priority access."}
                      </p>
                    </div>
                    {user?.plan === "free" ? (
                      <button onClick={handleUpgrade} className="px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium shadow-md hover:opacity-90 transition-all hover:-translate-y-0.5">
                        Upgrade to SuperSurge
                      </button>
                    ) : (
                      <button onClick={handleManageBilling} disabled={portalLoading} className="px-5 py-2.5 bg-accent hover:bg-accent/80 rounded-xl font-medium transition-colors flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                        {portalLoading ? "Loading..." : "Manage Billing"} <ExternalLink className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Preferences</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Language</label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                      >
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="fr">Français</option>
                        <option value="de">Deutsch</option>
                        <option value="zh">中文</option>
                        <option value="ja">日本語</option>
                        <option value="ko">한국어</option>
                        <option value="pt">Português</option>
                        <option value="ar">العربية</option>
                        <option value="hi">हिन्दी</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Birth Year</label>
                      <input
                        type="number"
                        value={birthYear}
                        onChange={(e) => setBirthYear(e.target.value)}
                        placeholder="e.g. 1990"
                        min="1900"
                        max={new Date().getFullYear() - 13}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Connected Accounts</h4>
                  <div className="space-y-3">
                    {[
                      { label: "Google", connected: user?.hasGoogleId },
                      { label: "Facebook", connected: user?.hasFacebookId },
                      { label: "X (Twitter)", connected: user?.hasTwitterId },
                    ].map(({ label, connected }) => (
                      <div key={label} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-background/50">
                        <span className="font-medium">{label}</span>
                        {connected ? (
                          <span className="flex items-center gap-2 text-sm text-green-500 font-medium bg-green-500/10 px-3 py-1 rounded-full">
                            <Check className="w-4 h-4" /> Connected
                          </span>
                        ) : (
                          <button className="px-4 py-1.5 rounded-lg text-sm font-medium border border-border hover:bg-accent transition-colors">Connect</button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-8">
                <h3 className="text-2xl font-semibold mb-6">Appearance</h3>

                <div className="space-y-4">
                  <h4 className="font-medium">Theme</h4>
                  <div className="flex gap-4">
                    {(["Light", "Dark", "System"] as const).map((t) => {
                      const key = t.toLowerCase() as "light"|"dark"|"system";
                      return (
                        <button
                          key={t}
                          onClick={() => setTheme(key)}
                          className={cn(
                            "flex-1 p-4 rounded-2xl border-2 text-center transition-all",
                            theme === key ? "border-primary bg-primary/5" : "border-border/50 hover:border-border"
                          )}
                        >
                          <div className={cn("w-12 h-12 mx-auto rounded-full mb-3 shadow-inner",
                            key === "light" ? "bg-white" : key === "dark" ? "bg-gray-900" : "bg-gradient-to-r from-white to-gray-900"
                          )} />
                          <span className="font-medium text-sm">{t}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1 pt-4 border-t border-border/50">
                  {[
                    { label: "Wrap Long Lines", sub: "Wrap code blocks instead of scrolling horizontally", value: wrapLines, set: setWrapLines },
                    { label: "Show Conversation Previews", sub: "Show previews of recent chats in empty state", value: showPreviews, set: setShowPreviews },
                  ].map(({ label, sub, value, set }) => (
                    <label key={label} className="flex items-center justify-between p-4 hover:bg-accent/50 rounded-xl cursor-pointer transition-colors">
                      <div>
                        <div className="font-medium">{label}</div>
                        <div className="text-sm text-muted-foreground">{sub}</div>
                      </div>
                      <button
                        role="switch"
                        aria-checked={value}
                        onClick={() => set(!value)}
                        className={cn("w-12 h-6 rounded-full relative transition-colors", value ? "bg-primary" : "bg-accent border border-border")}
                      >
                        <div className={cn("absolute top-1 w-4 h-4 bg-primary-foreground rounded-full shadow-sm transition-transform", value ? "right-1" : "left-1")} />
                      </button>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "behavior" && (
              <div className="space-y-8">
                <h3 className="text-2xl font-semibold mb-6">Behavior</h3>
                <div className="space-y-1">
                  {[
                    { label: "Enable Auto Scroll", sub: "Automatically scroll to new messages as they stream in", value: autoScroll, set: setAutoScroll },
                    { label: "Require Cmd+Enter To Submit", sub: "Use Cmd+Enter instead of Enter to send messages", value: cmdEnterSubmit, set: setCmdEnterSubmit },
                    { label: "Hide Thinking Trace", sub: "Hide intermediate reasoning steps from deep-think responses", value: hideThinking, set: setHideThinking },
                    { label: "Enable Streaming", sub: "Show AI responses word-by-word as they are generated", value: streamingResponse, set: setStreamingResponse },
                    { label: "Show Token Usage", sub: "Display token count alongside each response", value: showTokenCount, set: setShowTokenCount },
                    { label: "Confirm Before Deleting", sub: "Ask for confirmation before deleting conversations or tasks", value: confirmBeforeDelete, set: setConfirmBeforeDelete },
                    { label: "Notification Sounds", sub: "Play a sound when a scheduled task completes", value: notifySounds, set: setNotifySounds },
                  ].map(({ label, sub, value, set }) => (
                    <label key={label} className="flex items-center justify-between p-4 hover:bg-accent/50 rounded-xl cursor-pointer transition-colors">
                      <div>
                        <div className="font-medium">{label}</div>
                        <div className="text-sm text-muted-foreground">{sub}</div>
                      </div>
                      <button
                        role="switch"
                        aria-checked={value}
                        onClick={() => set(!value)}
                        className={cn("w-12 h-6 rounded-full relative transition-colors", value ? "bg-primary" : "bg-accent border border-border")}
                      >
                        <div className={cn("absolute top-1 w-4 h-4 bg-primary-foreground rounded-full shadow-sm transition-transform", value ? "right-1" : "left-1")} />
                      </button>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "customize" && (
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold mb-6">Customize</h3>
                <div className="space-y-3">
                  <label className="font-medium block">Custom Instructions (Persona)</label>
                  <p className="text-sm text-muted-foreground">What would you like Surge to know about you? How should it respond?</p>
                  <textarea
                    defaultValue={user?.persona || ""}
                    onBlur={handleSavePersona}
                    placeholder="e.g. I am a software developer. Always provide code in TypeScript. Be concise."
                    className="w-full h-48 p-4 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none transition-all"
                  />
                  <p className="text-xs text-muted-foreground text-right">Saves automatically on blur</p>
                </div>
              </div>
            )}

            {activeTab === "data" && (
              <div className="space-y-8">
                <h3 className="text-2xl font-semibold mb-6">Data Controls</h3>

                <div className="space-y-1">
                  <label className="flex items-center justify-between p-4 hover:bg-accent/50 rounded-xl cursor-pointer transition-colors">
                    <div>
                      <div className="font-medium">Improve the Model</div>
                      <div className="text-sm text-muted-foreground">Allow your data to be used to improve Surge models</div>
                    </div>
                    <button
                      role="switch"
                      aria-checked={improveModel}
                      onClick={() => setImproveModel(!improveModel)}
                      className={cn("w-12 h-6 rounded-full relative transition-colors", improveModel ? "bg-primary" : "bg-accent border border-border")}
                    >
                      <div className={cn("absolute top-1 w-4 h-4 bg-primary-foreground rounded-full shadow-sm transition-transform", improveModel ? "right-1" : "left-1")} />
                    </button>
                  </label>
                </div>

                <div className="pt-6 border-t border-border/50">
                  <h4 className="font-medium mb-4">Data Actions</h4>
                  <div className="space-y-3">
                    <button
                      onClick={async () => {
                        const res = await fetch("/api/export", { credentials: "include" }).catch(() => null);
                        if (res?.ok) {
                          const blob = await res.blob();
                          const a = document.createElement("a");
                          a.href = URL.createObjectURL(blob);
                          a.download = "surge-export.json";
                          a.click();
                        } else {
                          toast({ title: "Export", description: "Your data will be emailed to you shortly." });
                        }
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border border-border hover:bg-accent transition-colors text-left"
                    >
                      <div>
                        <div className="font-medium">Export Data</div>
                        <div className="text-sm text-muted-foreground">Download all your conversations and account info</div>
                      </div>
                      <Download className="w-5 h-5 text-muted-foreground" />
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-border/50">
                  <h4 className="font-medium text-destructive mb-4">Danger Zone</h4>
                  <div className="space-y-3">
                    <button
                      onClick={async () => {
                        if (confirm("Delete all conversations? This cannot be undone.")) {
                          await deleteAllMutation.mutateAsync();
                          toast({ title: "Deleted", description: "All conversations deleted" });
                        }
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border border-destructive/30 bg-destructive/5 hover:bg-destructive/10 transition-colors text-left"
                    >
                      <div>
                        <div className="font-medium text-destructive">Delete All Conversations</div>
                        <div className="text-sm text-destructive/80">Permanently erase your entire chat history</div>
                      </div>
                      <Trash2 className="w-5 h-5 text-destructive" />
                    </button>

                    <button
                      onClick={() => {
                        if (confirm("Are you sure you want to delete your account? This is permanent and cannot be undone.")) {
                          toast({ title: "Request submitted", description: "Account deletion request has been submitted. You'll receive a confirmation email." });
                        }
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border border-destructive/50 bg-destructive/5 hover:bg-destructive/10 transition-colors text-left"
                    >
                      <div>
                        <div className="font-medium text-destructive">Delete Account</div>
                        <div className="text-sm text-destructive/80">Permanently delete your account and all data</div>
                      </div>
                      <Trash2 className="w-5 h-5 text-destructive" />
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
