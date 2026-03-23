import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AdminLayout } from "./layout";
import {
  useAdminPage, useAdminPageVersions, useSaveDraft,
  usePublishPage, useRollbackVersion, type ComponentDef
} from "@/hooks/use-admin";
import {
  DndContext, closestCenter, DragEndEvent, DragOverlay, DragStartEvent, useSensor, useSensors, PointerSensor
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical, Plus, Trash2, Eye, EyeOff, Save, Upload, Clock, Sparkles,
  ChevronLeft, ChevronRight, X, Settings, History, Loader2, Wand2, AlertCircle, Globe
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { nanoid } from "nanoid";

const COMPONENT_LIBRARY = [
  { type: "Hero", label: "Hero", icon: "🦸", description: "Full-width hero with headline and CTA" },
  { type: "Features", label: "Features", icon: "✨", description: "Feature grid with icons" },
  { type: "Pricing", label: "Pricing", icon: "💳", description: "Pricing cards with plans" },
  { type: "Testimonials", label: "Testimonials", icon: "💬", description: "User testimonials carousel" },
  { type: "CTA", label: "CTA", icon: "🎯", description: "Call to action section" },
  { type: "FAQ", label: "FAQ", icon: "❓", description: "Frequently asked questions" },
  { type: "Newsletter", label: "Newsletter", icon: "📧", description: "Email sign-up form" },
  { type: "Stats", label: "Stats", icon: "📊", description: "Key statistics display" },
  { type: "BlogPosts", label: "Blog Posts", icon: "📝", description: "Recent blog posts grid" },
  { type: "Team", label: "Team", icon: "👥", description: "Team member cards" },
  { type: "ImageGrid", label: "Image Grid", icon: "🖼️", description: "Responsive image gallery" },
  { type: "VideoEmbed", label: "Video", icon: "🎬", description: "Embedded video player" },
];

const DEFAULT_PROPS: Record<string, Record<string, unknown>> = {
  Hero: { headline: "Welcome to Surge", subheadline: "The most powerful AI assistant", ctaText: "Get Started", ctaUrl: "/login", bgColor: "#09090b" },
  Features: { title: "Everything you need", items: ["AI Chat", "Voice Input", "Image Generation", "Task Scheduling"] },
  Pricing: { title: "Simple Pricing", plans: [{ name: "Free", price: "$0", features: ["5 chats/day", "Basic AI"] }, { name: "SuperSurge", price: "$20/mo", features: ["Unlimited", "All models", "Priority"] }] },
  Testimonials: { title: "Loved by users", items: [{ name: "Alex", text: "Surge is incredible!", avatar: "" }] },
  CTA: { headline: "Ready to get started?", ctaText: "Start for free", ctaUrl: "/login" },
  FAQ: { title: "Common questions", items: [{ q: "What is Surge?", a: "Surge is an AI-powered platform." }] },
  Newsletter: { title: "Stay updated", placeholder: "Enter your email" },
  Stats: { items: [{ label: "Users", value: "10K+" }, { label: "Chats", value: "1M+" }] },
  BlogPosts: { title: "Latest from the blog", posts: [] },
  Team: { title: "Meet the team", members: [] },
  ImageGrid: { title: "Gallery", images: [] },
  VideoEmbed: { url: "https://www.youtube.com/embed/dQw4w9WgXcQ", title: "Featured Video" },
};

function ComponentThumbnail({ component }: { component: ComponentDef }) {
  const libItem = COMPONENT_LIBRARY.find((c) => c.type === component.componentType);
  const props = component.propsJson;
  return (
    <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50 text-xs">
      <div className="text-lg mb-1">{libItem?.icon ?? "📦"}</div>
      {component.componentType === "Hero" && (
        <div>
          <div className="font-bold text-zinc-200 truncate">{(props.headline as string) || "Hero"}</div>
          <div className="text-zinc-400 truncate text-[11px]">{(props.subheadline as string) || ""}</div>
        </div>
      )}
      {component.componentType === "Features" && (
        <div>
          <div className="font-medium text-zinc-300">{(props.title as string) || "Features"}</div>
          <div className="text-zinc-500">{(props.items as string[])?.length ?? 0} items</div>
        </div>
      )}
      {component.componentType === "Pricing" && (
        <div>
          <div className="font-medium text-zinc-300">{(props.title as string) || "Pricing"}</div>
          <div className="text-zinc-500">{(props.plans as unknown[])?.length ?? 0} plans</div>
        </div>
      )}
      {!["Hero", "Features", "Pricing"].includes(component.componentType) && (
        <div className="font-medium text-zinc-300">{libItem?.label ?? component.componentType}</div>
      )}
    </div>
  );
}

function SortableCard({ component, isSelected, onSelect, onRemove }: {
  component: ComponentDef;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: component.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      className={cn(
        "relative group rounded-xl border-2 cursor-pointer transition-all",
        isSelected ? "border-violet-500" : "border-transparent hover:border-zinc-600"
      )}
      onClick={onSelect}
    >
      <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing text-zinc-500" {...attributes} {...listeners}>
        <GripVertical className="w-4 h-4" />
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute right-2 top-2 z-10 w-6 h-6 rounded bg-red-500/10 text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 flex items-center justify-center transition-all"
      >
        <X className="w-3 h-3" />
      </button>
      <div className="pl-7 pr-8">
        <ComponentThumbnail component={component} />
      </div>
    </div>
  );
}

function PropsEditor({ component, onChange }: { component: ComponentDef; onChange: (props: Record<string, unknown>) => void }) {
  const libItem = COMPONENT_LIBRARY.find((c) => c.type === component.componentType);
  const props = component.propsJson;

  const set = (key: string, val: unknown) => onChange({ ...props, [key]: val });

  return (
    <div className="space-y-4 text-sm">
      <div className="font-medium text-zinc-200 flex items-center gap-2">
        <span>{libItem?.icon}</span> {libItem?.label ?? component.componentType}
      </div>

      {component.componentType === "Hero" && (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Headline</label>
            <input value={(props.headline as string) ?? ""} onChange={(e) => set("headline", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Subheadline</label>
            <textarea value={(props.subheadline as string) ?? ""} onChange={(e) => set("subheadline", e.target.value)}
              rows={2} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 resize-none" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">CTA Text</label>
            <input value={(props.ctaText as string) ?? ""} onChange={(e) => set("ctaText", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">CTA URL</label>
            <input value={(props.ctaUrl as string) ?? ""} onChange={(e) => set("ctaUrl", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
        </div>
      )}

      {component.componentType === "Features" && (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Section Title</label>
            <input value={(props.title as string) ?? ""} onChange={(e) => set("title", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Feature Items (one per line)</label>
            <textarea
              value={((props.items as string[]) ?? []).join("\n")}
              onChange={(e) => set("items", e.target.value.split("\n").filter(Boolean))}
              rows={4}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
            />
          </div>
        </div>
      )}

      {component.componentType === "CTA" && (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Headline</label>
            <input value={(props.headline as string) ?? ""} onChange={(e) => set("headline", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Button Text</label>
            <input value={(props.ctaText as string) ?? ""} onChange={(e) => set("ctaText", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Button URL</label>
            <input value={(props.ctaUrl as string) ?? ""} onChange={(e) => set("ctaUrl", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
        </div>
      )}

      {component.componentType === "Newsletter" && (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Title</label>
            <input value={(props.title as string) ?? ""} onChange={(e) => set("title", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Placeholder text</label>
            <input value={(props.placeholder as string) ?? ""} onChange={(e) => set("placeholder", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
        </div>
      )}

      {component.componentType === "VideoEmbed" && (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Embed URL</label>
            <input value={(props.url as string) ?? ""} onChange={(e) => set("url", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
              placeholder="https://www.youtube.com/embed/..." />
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">Title</label>
            <input value={(props.title as string) ?? ""} onChange={(e) => set("title", e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
        </div>
      )}

      {["Pricing", "Testimonials", "FAQ", "Stats", "BlogPosts", "Team", "ImageGrid"].includes(component.componentType) && (
        <div>
          <label className="text-xs text-zinc-500 mb-1 block">Title</label>
          <input value={(props.title as string) ?? ""} onChange={(e) => set("title", e.target.value)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500" />
          <div className="mt-3 text-xs text-zinc-600">Edit complex data (JSON):</div>
          <textarea
            value={JSON.stringify(props, null, 2)}
            onChange={(e) => {
              try { onChange(JSON.parse(e.target.value)); } catch { /* invalid JSON */ }
            }}
            rows={8}
            className="w-full mt-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-mono text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
          />
        </div>
      )}
    </div>
  );
}

function AiAssistModal({ component, onApply, onClose }: {
  component: ComponentDef;
  onApply: (props: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<Record<string, unknown> | null>(null);
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!goal.trim()) return;
    setLoading(true);
    setSuggestion(null);
    try {
      const body = {
        model: "openai",
        messages: [
          {
            role: "system",
            content: `You are a web page content editor. Given a component type and its current props, suggest improved props JSON based on the user's goal. Return ONLY valid JSON with the updated props object.`
          },
          {
            role: "user",
            content: `Component: ${component.componentType}\nCurrent props: ${JSON.stringify(component.propsJson, null, 2)}\n\nGoal: ${goal}\n\nReturn only the JSON object with updated props.`
          }
        ],
        stream: false,
      };
      const res = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content ?? "";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        setSuggestion(JSON.parse(jsonMatch[0]));
      } else {
        toast({ description: "Could not parse AI suggestion", variant: "destructive" });
      }
    } catch {
      toast({ description: "AI request failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-violet-400" />
            <span className="font-semibold text-zinc-200">AI Assist</span>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-xs text-zinc-400">
            Describe what you want to change in the <strong className="text-zinc-300">{component.componentType}</strong> component.
          </div>

          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={3}
            placeholder="e.g. Make the headline more urgent and focus on enterprise users. Change the CTA to 'Book a Demo'."
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 resize-none"
          />

          <button
            onClick={handleGenerate}
            disabled={loading || !goal.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm rounded-lg transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Generating..." : "Generate Suggestion"}
          </button>

          {suggestion && (
            <div className="space-y-3">
              <div className="text-xs text-zinc-400 font-medium">AI Suggestion:</div>
              <div className="bg-zinc-800 rounded-lg p-3 max-h-40 overflow-y-auto">
                <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">{JSON.stringify(suggestion, null, 2)}</pre>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { onApply(suggestion); onClose(); }}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm rounded-lg transition-colors"
                >
                  Apply
                </button>
                <button onClick={() => setSuggestion(null)} className="px-4 py-2 text-zinc-400 hover:text-zinc-200 text-sm transition-colors">
                  Discard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SeoPanel({ pageId, pageData, onClose }: {
  pageId: number;
  pageData: { title: string; description: string; slug: string; ogImageUrl: string | null; isIndexed: boolean } | undefined;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(pageData?.title ?? "");
  const [description, setDescription] = useState(pageData?.description ?? "");
  const [ogImage, setOgImage] = useState(pageData?.ogImageUrl ?? "");
  const [isIndexed, setIsIndexed] = useState(pageData?.isIndexed ?? true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/pages/${pageId}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title, description, ogImageUrl: ogImage || null, isIndexed }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast({ description: "SEO settings saved" });
      onClose();
    } catch {
      toast({ description: "Failed to save settings", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end pointer-events-none">
      <div className="pointer-events-auto w-80 bg-zinc-900 border-l border-zinc-800 h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Globe className="w-4 h-4 text-violet-400" /> SEO & Page Settings
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-200 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="text-xs text-zinc-400 mb-1 block">Page Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500" />
            <div className="text-[10px] text-zinc-600 mt-1">{title.length}/60 chars</div>
          </div>
          <div>
            <label className="text-xs text-zinc-400 mb-1 block">Meta Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              rows={3} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500 resize-none" />
            <div className="text-[10px] text-zinc-600 mt-1">{description.length}/160 chars</div>
          </div>
          <div>
            <label className="text-xs text-zinc-400 mb-1 block">OG Image URL</label>
            <input value={ogImage} onChange={(e) => setOgImage(e.target.value)}
              placeholder="https://..." className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-zinc-400 mb-1 block">Page Slug</label>
            <div className="px-3 py-2 bg-zinc-800/50 border border-zinc-700/50 rounded-lg text-sm text-zinc-500 font-mono">
              {pageData?.slug ?? "/"}
            </div>
            <div className="text-[10px] text-zinc-600 mt-1">Slug cannot be changed after creation</div>
          </div>
          <div className="flex items-center gap-3 py-2">
            <button
              onClick={() => setIsIndexed((v) => !v)}
              className={cn("relative w-10 h-5 rounded-full transition-colors", isIndexed ? "bg-violet-600" : "bg-zinc-700")}
            >
              <div className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform", isIndexed ? "translate-x-5" : "translate-x-0.5")} />
            </button>
            <div>
              <div className="text-sm text-zinc-300">Search Engine Indexing</div>
              <div className="text-[10px] text-zinc-500">{isIndexed ? "Page will be indexed" : "Page excluded from search"}</div>
            </div>
          </div>
        </div>
        <div className="p-5 border-t border-zinc-800">
          <button onClick={handleSave} disabled={saving}
            className="w-full py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

export function PageEditor() {
  const { id } = useParams<{ id: string }>();
  const pageId = parseInt(id ?? "0");
  const navigate = useNavigate();
  const { toast } = useToast();

  const { data: pageData, isLoading } = useAdminPage(pageId);
  const { data: versions } = useAdminPageVersions(pageId);
  const saveDraftMut = useSaveDraft();
  const publishMut = usePublishPage();
  const rollbackMut = useRollbackVersion();

  const [components, setComponents] = useState<ComponentDef[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showVersions, setShowVersions] = useState(false);
  const [showAiAssist, setShowAiAssist] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [showSeo, setShowSeo] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const lastVersionIdRef = useRef<number | null>(null);

  useEffect(() => {
    const versionId = pageData?.version?.id ?? null;
    if (pageData?.components && versionId !== lastVersionIdRef.current) {
      lastVersionIdRef.current = versionId;
      setComponents(
        pageData.components.map((c: { componentType: string; sortOrder: number; propsJson: Record<string, unknown> }) => ({
          id: nanoid(),
          componentType: c.componentType,
          sortOrder: c.sortOrder,
          propsJson: c.propsJson,
        }))
      );
    } else if (pageData && !pageData.components?.length && lastVersionIdRef.current === null) {
      lastVersionIdRef.current = 0;
      setComponents([]);
    }
  }, [pageData]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragStart = (event: DragStartEvent) => setActiveId(event.active.id as string);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (over && active.id !== over.id) {
      setComponents((items) => {
        const oldIdx = items.findIndex((i) => i.id === active.id);
        const newIdx = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIdx, newIdx).map((c, i) => ({ ...c, sortOrder: i }));
      });
    }
  };

  const addComponent = (type: string) => {
    const newComp: ComponentDef = {
      id: nanoid(),
      componentType: type,
      sortOrder: components.length,
      propsJson: DEFAULT_PROPS[type] ?? {},
    };
    setComponents((prev) => [...prev, newComp]);
    setSelectedId(newComp.id);
  };

  const removeComponent = (id: string) => {
    setComponents((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const updateProps = (id: string, props: Record<string, unknown>) => {
    setComponents((prev) => prev.map((c) => c.id === id ? { ...c, propsJson: props } : c));
  };

  const handleSaveDraft = async () => {
    await saveDraftMut.mutateAsync({ pageId, components });
    toast({ description: "Draft saved" });
  };

  const handleRollback = async (versionId: number) => {
    await rollbackMut.mutateAsync({ pageId, versionId });
    toast({ description: "Rolled back to selected version" });
    setShowVersions(false);
    lastVersionIdRef.current = null;
  };

  const handlePublishWithValidation = () => {
    const issues: string[] = [];
    const hasHero = components.some((c) => c.componentType === "Hero");
    if (components.length === 0) issues.push("Page has no components");
    if (hasHero) {
      const hero = components.find((c) => c.componentType === "Hero");
      if (!hero?.propsJson?.headline) issues.push("Hero headline is empty");
    }
    if (issues.length > 0) {
      setShowPublishModal(true);
    } else {
      void handlePublish();
    }
  };

  const handlePublish = async () => {
    await publishMut.mutateAsync({ pageId, components, scheduledAt: scheduledAt || undefined });
    toast({ description: scheduledAt ? "Publication scheduled" : "Page published" });
    setShowPublishModal(false);
  };

  const selectedComp = components.find((c) => c.id === selectedId);
  const activeComp = components.find((c) => c.id === activeId);

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {showAiAssist && selectedComp && (
        <AiAssistModal
          component={selectedComp}
          onApply={(props) => updateProps(selectedComp.id, props)}
          onClose={() => setShowAiAssist(false)}
        />
      )}

      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
            <h2 className="text-lg font-bold text-white mb-2">Confirm Publish</h2>
            <p className="text-zinc-400 text-sm mb-4">
              {components.length === 0
                ? "This page has no components. Publishing an empty page will clear any existing content."
                : "Some components may have empty required fields. Publish anyway?"}
            </p>
            <div className="space-y-2 mb-5">
              {components.length === 0 && (
                <div className="flex items-start gap-2 text-xs text-amber-400 bg-amber-500/10 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> No components added yet
                </div>
              )}
              {components.find((c) => c.componentType === "Hero" && !c.propsJson?.headline) && (
                <div className="flex items-start gap-2 text-xs text-amber-400 bg-amber-500/10 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> Hero headline is empty
                </div>
              )}
              {scheduledAt && (
                <div className="flex items-start gap-2 text-xs text-blue-400 bg-blue-500/10 rounded-lg px-3 py-2">
                  <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" /> Scheduled for {new Date(scheduledAt).toLocaleString()}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowPublishModal(false)}
                className="flex-1 px-4 py-2 text-sm border border-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-lg transition-colors">
                Cancel
              </button>
              <button onClick={() => void handlePublish()} disabled={publishMut.isPending}
                className="flex-1 px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                {publishMut.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                Publish Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {showSeo && (
        <SeoPanel pageId={pageId} pageData={pageData} onClose={() => setShowSeo(false)} />
      )}

      <div className="flex flex-col h-[calc(100vh-113px)]">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/admin/pages")} className="text-zinc-500 hover:text-zinc-300 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-white">{pageData?.title ?? "Page Editor"}</h1>
              <div className="text-xs text-zinc-500 font-mono">{pageData?.slug}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewMode((p) => !p)}
              className={cn("flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border transition-colors",
                previewMode ? "border-violet-500 text-violet-400 bg-violet-500/10" : "border-zinc-700 text-zinc-400 hover:border-zinc-600")}
            >
              {previewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {previewMode ? "Exit Preview" : "Preview"}
            </button>
            <button onClick={() => setShowVersions(!showVersions)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 border border-zinc-700 hover:border-zinc-600 rounded-lg transition-colors">
              <History className="w-3.5 h-3.5" /> History
            </button>
            <button onClick={handleSaveDraft} disabled={saveDraftMut.isPending}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 border border-zinc-700 hover:border-zinc-600 rounded-lg transition-colors disabled:opacity-50">
              {saveDraftMut.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Draft
            </button>
            <button onClick={() => setShowSeo(!showSeo)}
              className={cn("flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-lg transition-colors",
                showSeo ? "border-violet-500 text-violet-400 bg-violet-500/10" : "border-zinc-700 text-zinc-400 hover:border-zinc-600")}>
              <Settings className="w-3.5 h-3.5" /> SEO
            </button>
            <button onClick={handlePublishWithValidation} disabled={publishMut.isPending}
              className="flex items-center gap-1.5 px-4 py-1.5 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors disabled:opacity-50">
              {publishMut.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Publish
            </button>
          </div>
        </div>

        <div className="flex gap-4 flex-1 min-h-0">
          {/* Left: Component Library */}
          {!previewMode && (
            <div className="w-52 shrink-0 bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800">
                <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Components</div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {COMPONENT_LIBRARY.map((item) => (
                  <button
                    key={item.type}
                    onClick={() => addComponent(item.type)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-left group"
                    title={item.description}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span className="flex-1 text-xs">{item.label}</span>
                    <Plus className="w-3 h-3 text-zinc-600 group-hover:text-violet-400 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Center: Canvas */}
          <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
              <div className="text-xs text-zinc-500">{components.length} component{components.length !== 1 ? "s" : ""}</div>
              <div className="text-xs text-zinc-600">Drag to reorder</div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {components.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-zinc-600 py-20">
                  <div className="text-4xl mb-3">📄</div>
                  <div className="text-sm font-medium text-zinc-500">Empty page</div>
                  <div className="text-xs mt-1">Add components from the library on the left</div>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext items={components.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                      {components.map((comp) => (
                        <SortableCard
                          key={comp.id}
                          component={comp}
                          isSelected={selectedId === comp.id}
                          onSelect={() => setSelectedId(comp.id)}
                          onRemove={() => removeComponent(comp.id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                  <DragOverlay>
                    {activeComp && (
                      <div className="bg-zinc-800 border border-violet-500 rounded-xl p-4 shadow-2xl opacity-90">
                        <ComponentThumbnail component={activeComp} />
                      </div>
                    )}
                  </DragOverlay>
                </DndContext>
              )}
            </div>
          </div>

          {/* Right: Properties + Version History */}
          {!previewMode && (
            <div className="w-64 shrink-0 flex flex-col gap-3">
              {/* Properties Panel */}
              {selectedComp ? (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col overflow-hidden flex-1">
                  <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                    <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Settings className="w-3 h-3" /> Properties
                    </div>
                    <button
                      onClick={() => setShowAiAssist(true)}
                      className="flex items-center gap-1 px-2 py-1 text-xs text-violet-400 hover:bg-violet-500/10 rounded transition-colors"
                    >
                      <Wand2 className="w-3 h-3" /> AI
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    <PropsEditor
                      component={selectedComp}
                      onChange={(props) => updateProps(selectedComp.id, props)}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-600">
                  <Settings className="w-8 h-8 mb-2 opacity-30" />
                  <div className="text-xs">Select a component to edit its properties</div>
                </div>
              )}

              {/* Publish Settings */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shrink-0">
                <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Publish Settings</div>
                <label className="block text-xs text-zinc-500 mb-1">Schedule for (optional)</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              {/* Version History */}
              {showVersions && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shrink-0">
                  <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                    <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3 h-3" /> Version History
                    </div>
                    <button onClick={() => setShowVersions(false)} className="text-zinc-600 hover:text-zinc-400">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {versions?.map((v: { id: number; status: string; createdAt: string }, i: number) => (
                      <div key={v.id} className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                        <div>
                          <div className="text-xs text-zinc-300">v{versions.length - i}</div>
                          <div className="text-[10px] text-zinc-500">{new Date(v.createdAt).toLocaleString()}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                            v.status === "published" ? "bg-green-500/10 text-green-400" : "bg-zinc-700 text-zinc-400"
                          }`}>{v.status}</span>
                          {i > 0 && (
                            <button
                              onClick={() => handleRollback(v.id)}
                              className="text-[10px] text-violet-400 hover:text-violet-300 transition-colors"
                            >
                              Restore
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
