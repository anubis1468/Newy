import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { 
  User, Palette, Settings as SettingsIcon, Sliders, Shield, 
  ExternalLink, Trash2, Download, Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateBillingPortal, useCreateCheckout, useUpdatePersona, useDeleteAllConversations } from "@workspace/api-client-react";
import { useToast } from "@/components/ui/use-toast";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>("account");
  const { toast } = useToast();
  
  const portalMutation = useCreateBillingPortal();
  const checkoutMutation = useCreateCheckout();
  const personaMutation = useUpdatePersona();
  const deleteAllMutation = useDeleteAllConversations();

  const handleManageBilling = async () => {
    try {
      const res = await portalMutation.mutateAsync();
      window.location.href = res.url;
    } catch (e) {
      toast({ title: "Error", description: "Could not open billing portal", variant: "destructive" });
    }
  };

  const handleUpgrade = async () => {
    try {
      const res = await checkoutMutation.mutateAsync();
      window.location.href = res.url;
    } catch (e) {
      toast({ title: "Error", description: "Could not start checkout", variant: "destructive" });
    }
  };

  const handleSavePersona = async (e: React.FocusEvent<HTMLTextAreaElement>) => {
    try {
      await personaMutation.mutateAsync({ data: { persona: e.target.value } });
      toast({ title: "Saved", description: "Persona updated successfully" });
    } catch (e) {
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
        {/* Settings Sidebar */}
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

        {/* Settings Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-card">
          <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            
            {activeTab === "account" && (
              <div className="space-y-8">
                <div>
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
                      <button onClick={handleManageBilling} className="px-5 py-2.5 bg-accent hover:bg-accent/80 rounded-xl font-medium transition-colors flex items-center gap-2">
                        Manage Billing <ExternalLink className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Connected Accounts</h4>
                  <div className="space-y-3">
                    {['Google', 'Facebook', 'X (Twitter)'].map((provider, i) => (
                      <div key={provider} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-background/50">
                        <span className="font-medium">{provider}</span>
                        {(i === 0 && user?.hasGoogleId) || (i === 1 && user?.hasFacebookId) || (i === 2 && user?.hasTwitterId) ? (
                          <span className="flex items-center gap-2 text-sm text-green-500 font-medium bg-green-500/10 px-3 py-1 rounded-full"><Check className="w-4 h-4"/> Connected</span>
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
                    {['Light', 'Dark', 'System'].map((theme) => (
                      <button key={theme} className={cn(
                        "flex-1 p-4 rounded-2xl border-2 text-center transition-all",
                        theme === 'Dark' ? "border-primary bg-primary/5" : "border-border/50 hover:border-border"
                      )}>
                        <div className={cn("w-12 h-12 mx-auto rounded-full mb-3 shadow-inner", 
                          theme === 'Light' ? "bg-white" : theme === 'Dark' ? "bg-gray-900" : "bg-gradient-to-r from-white to-gray-900"
                        )} />
                        <span className="font-medium text-sm">{theme}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1 pt-4 border-t border-border/50">
                  <label className="flex items-center justify-between p-4 hover:bg-accent/50 rounded-xl cursor-pointer transition-colors">
                    <div>
                      <div className="font-medium">Wrap Long Lines</div>
                      <div className="text-sm text-muted-foreground">Wrap code blocks instead of scrolling horizontally</div>
                    </div>
                    <div className="w-12 h-6 bg-primary rounded-full relative">
                      <div className="absolute right-1 top-1 w-4 h-4 bg-primary-foreground rounded-full shadow-sm" />
                    </div>
                  </label>
                  <label className="flex items-center justify-between p-4 hover:bg-accent/50 rounded-xl cursor-pointer transition-colors">
                    <div>
                      <div className="font-medium">Show Conversation Previews</div>
                      <div className="text-sm text-muted-foreground">Show previews of recent chats in empty state</div>
                    </div>
                    <div className="w-12 h-6 bg-primary rounded-full relative">
                      <div className="absolute right-1 top-1 w-4 h-4 bg-primary-foreground rounded-full shadow-sm" />
                    </div>
                  </label>
                </div>
              </div>
            )}

            {activeTab === "customize" && (
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold mb-6">Customize</h3>
                <div className="space-y-3">
                  <label className="font-medium block">Custom Instructions (Persona)</label>
                  <p className="text-sm text-muted-foreground">What would you like Surge to know about you to provide better responses? How should Surge respond?</p>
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
                      <div className="text-sm text-muted-foreground">Allow your data to be used to train Surge models</div>
                    </div>
                    <div className="w-12 h-6 bg-accent rounded-full relative border border-border">
                      <div className="absolute left-1 top-[3px] w-4 h-4 bg-muted-foreground rounded-full shadow-sm" />
                    </div>
                  </label>
                </div>

                <div className="pt-6 border-t border-border/50">
                  <h4 className="font-medium text-destructive mb-4">Danger Zone</h4>
                  <div className="space-y-3">
                    <button className="w-full flex items-center justify-between p-4 rounded-xl border border-border hover:bg-accent transition-colors text-left">
                      <div>
                        <div className="font-medium">Export Data</div>
                        <div className="text-sm text-muted-foreground">Download all your conversations and account info</div>
                      </div>
                      <Download className="w-5 h-5 text-muted-foreground" />
                    </button>
                    
                    <button 
                      onClick={async () => {
                        if (confirm("Are you sure? This cannot be undone.")) {
                          await deleteAllMutation.mutateAsync();
                          toast({ title: "Deleted", description: "All conversations deleted" });
                        }
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border border-destructive/30 bg-destructive/5 hover:bg-destructive/10 transition-colors text-left"
                    >
                      <div>
                        <div className="font-medium text-destructive">Delete All Conversations</div>
                        <div className="text-sm text-destructive/80">Permanently erase your chat history</div>
                      </div>
                      <Trash2 className="w-5 h-5 text-destructive" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === "behavior") && (
              <div className="space-y-8">
                <h3 className="text-2xl font-semibold mb-6">Behavior</h3>
                <div className="space-y-1">
                  {['Enable Auto Scroll', 'Require Cmd+Enter To Submit', 'Hide Thinking Trace'].map(opt => (
                     <label key={opt} className="flex items-center justify-between p-4 hover:bg-accent/50 rounded-xl cursor-pointer transition-colors">
                      <div className="font-medium">{opt}</div>
                      <div className="w-12 h-6 bg-primary rounded-full relative">
                        <div className="absolute right-1 top-1 w-4 h-4 bg-primary-foreground rounded-full shadow-sm" />
                      </div>
                   </label>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
