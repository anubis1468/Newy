import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AdminLayout } from "./layout";
import {
  useAdminPage, useAdminPageVersions, useSaveDraft,
  usePublishPage, useRollbackVersion, type ComponentDef
} from "@/hooks/use-admin";
import {
  DndContext, closestCenter, DragEndEvent, DragOverlay, DragStartEvent, useSensor, useSensors, PointerSensor,
  useDraggable, useDroppable
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical, Plus, Trash2, Eye, Save, Upload, Clock, Sparkles,
  ChevronLeft, ChevronRight, X, Settings, History, Loader2, Wand2, AlertCircle, Globe,
  Monitor, Tablet, Smartphone, Sun, Moon
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { nanoid } from "nanoid";

const COMPONENT_LIBRARY = [
  { type: "Hero", label: "Hero", icon: "🦸", description: "Full-width hero with headline and CTA", category: "Layout" },
  { type: "Features", label: "Features", icon: "✨", description: "Feature grid with icons", category: "Layout" },
  { type: "CTA", label: "CTA", icon: "🎯", description: "Call to action section", category: "Layout" },
  { type: "Banner", label: "Banner", icon: "📣", description: "Announcement banner bar", category: "Layout" },
  { type: "Separator", label: "Separator", icon: "—", description: "Divider / whitespace block", category: "Layout" },
  { type: "Testimonials", label: "Testimonials", icon: "💬", description: "User testimonials carousel", category: "Content" },
  { type: "FAQ", label: "FAQ", icon: "❓", description: "Frequently asked questions", category: "Content" },
  { type: "BlogPosts", label: "Blog Posts", icon: "📝", description: "Recent blog posts grid", category: "Content" },
  { type: "Team", label: "Team", icon: "👥", description: "Team member cards", category: "Content" },
  { type: "ImageGrid", label: "Image Grid", icon: "🖼️", description: "Responsive image gallery", category: "Content" },
  { type: "Pricing", label: "Pricing", icon: "💳", description: "Pricing cards with plans", category: "Commerce" },
  { type: "Stats", label: "Stats", icon: "📊", description: "Key statistics display", category: "Commerce" },
  { type: "Newsletter", label: "Newsletter", icon: "📧", description: "Email sign-up form", category: "Commerce" },
  { type: "VideoEmbed", label: "Video", icon: "🎬", description: "Embedded video player", category: "Media" },
  { type: "Footer", label: "Footer", icon: "🔗", description: "Site footer with links and copyright", category: "Layout" },
];

const DEFAULT_PROPS: Record<string, Record<string, unknown>> = {
  Hero: { headline: "Welcome to Surge", subheadline: "The most powerful AI assistant", ctaText: "Get Started", ctaUrl: "/login", bgColor: "#09090b" },
  Features: { title: "Everything you need", items: ["AI Chat", "Voice Input", "Image Generation", "Task Scheduling"] },
  Pricing: { title: "Simple Pricing", plans: [{ name: "Free", price: "$0", features: ["5 chats/day", "Basic AI"] }, { name: "SuperSurge", price: "$20/mo", features: ["Unlimited", "All models", "Priority"] }] },
  Testimonials: { title: "Loved by users", items: [{ name: "Alex", text: "Surge is incredible!", avatar: "" }] },
  CTA: { headline: "Ready to get started?", ctaText: "Start for free", ctaUrl: "/login" },
  FAQ: { title: "Common questions", items: [{ q: "What is Surge?", a: "Surge is an AI-powered platform." }] },
  Newsletter: { title: "Stay updated", placeholder: "Enter your email" },
  Stats: { headline: "Built at Scale", liveData: true, stats: [] },
  BlogPosts: { title: "Latest from the blog", posts: [] },
  Team: { title: "Meet the team", members: [] },
  ImageGrid: { title: "Gallery", images: [] },
  VideoEmbed: { url: "", headline: "See It in Action", subtext: "" },
  Banner: { text: "🎉 New feature launched — try it now!", ctaLabel: "Learn more", ctaUrl: "#" },
  Separator: { spacing: "py-12", showLine: true, bg: "bg-zinc-950" },
  Footer: { brand: "Surge", tagline: "AI for everyone.", links: [{ label: "Privacy", url: "#" }, { label: "Terms", url: "#" }], copyright: `© ${new Date().getFullYear()} Surge. All rights reserved.` },
};

function SectionPreview({ component, darkMode }: { component: ComponentDef; darkMode: boolean }) {
  const props = component.propsJson;
  const bg = darkMode ? "bg-zinc-950" : "bg-white";
  const text = darkMode ? "text-white" : "text-zinc-900";
  const muted = darkMode ? "text-zinc-400" : "text-zinc-500";
  const card = darkMode ? "bg-zinc-800 border-zinc-700" : "bg-zinc-50 border-zinc-200";

  if (component.componentType === "Hero") {
    return (
      <div className={cn("py-10 px-8 text-center", bg)}>
        <div className="text-2xl font-extrabold tracking-tight mb-2 line-clamp-2" style={{ color: darkMode ? "#fff" : "#09090b" }}>
          {(props.headline as string) || "Your Headline Here"}
        </div>
        <div className={cn("text-sm mb-5 line-clamp-2", muted)}>
          {(props.subheadline as string) || "Your subheadline goes here."}
        </div>
        <div className="flex justify-center gap-2">
          <div className="px-4 py-1.5 bg-violet-600 text-white text-xs rounded-lg">{(props.ctaText as string) || "Get Started"}</div>
        </div>
      </div>
    );
  }
  if (component.componentType === "Features") {
    const items = (props.items as string[]) ?? ["Feature 1", "Feature 2", "Feature 3"];
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("text-center font-bold mb-5", text)}>{(props.title as string) || "Features"}</div>
        <div className="grid grid-cols-3 gap-2">
          {items.slice(0, 6).map((item, i) => (
            <div key={i} className={cn("rounded-lg p-3 border text-xs", card)}>
              <div className="text-base mb-1">✨</div>
              <div className={cn("font-medium truncate", text)}>{item}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (component.componentType === "Pricing") {
    const plans = (props.plans as Array<{ name: string; price: string }>) ?? [];
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("text-center font-bold mb-5", text)}>{(props.title as string) || "Pricing"}</div>
        <div className="flex gap-3 justify-center">
          {plans.slice(0, 3).map((plan, i) => (
            <div key={i} className={cn("flex-1 rounded-xl border p-4 text-center", card, i === 1 ? "ring-2 ring-violet-500" : "")}>
              <div className={cn("text-xs font-semibold mb-1", muted)}>{plan.name}</div>
              <div className={cn("text-lg font-bold", text)}>{plan.price}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (component.componentType === "Testimonials") {
    const items = (props.items as Array<{ name: string; text: string }>) ?? [];
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("text-center font-bold mb-5", text)}>{(props.title as string) || "Testimonials"}</div>
        <div className="grid grid-cols-2 gap-3">
          {items.slice(0, 2).map((t, i) => (
            <div key={i} className={cn("rounded-xl border p-3", card)}>
              <div className={cn("text-xs italic mb-2", muted)}>"{t.text}"</div>
              <div className={cn("text-xs font-semibold", text)}>— {t.name}</div>
            </div>
          ))}
          {items.length === 0 && <div className={cn("col-span-2 text-center text-xs py-3", muted)}>Add testimonials in properties panel</div>}
        </div>
      </div>
    );
  }
  if (component.componentType === "CTA") {
    return (
      <div className={cn("py-10 px-8 text-center rounded-xl mx-4", darkMode ? "bg-violet-900/30" : "bg-violet-50")}>
        <div className={cn("text-lg font-bold mb-3", text)}>{(props.headline as string) || "Ready to get started?"}</div>
        <div className="inline-block px-5 py-2 bg-violet-600 text-white text-xs rounded-lg">{(props.ctaText as string) || "Get Started"}</div>
      </div>
    );
  }
  if (component.componentType === "FAQ") {
    const items = (props.items as Array<{ q: string; a: string }>) ?? [];
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("font-bold mb-4", text)}>{(props.title as string) || "FAQs"}</div>
        <div className="space-y-2">
          {items.slice(0, 3).map((item, i) => (
            <div key={i} className={cn("border rounded-lg p-3", card)}>
              <div className={cn("text-xs font-semibold", text)}>{item.q}</div>
            </div>
          ))}
          {items.length === 0 && <div className={cn("text-xs", muted)}>Add FAQ items in properties</div>}
        </div>
      </div>
    );
  }
  if (component.componentType === "Newsletter") {
    return (
      <div className={cn("py-10 px-8 text-center", bg)}>
        <div className={cn("font-bold mb-2", text)}>{(props.title as string) || "Stay Updated"}</div>
        <div className="flex gap-2 max-w-xs mx-auto mt-4">
          <div className={cn("flex-1 border rounded-lg px-3 py-1.5 text-xs", card, muted)}>{(props.placeholder as string) || "your@email.com"}</div>
          <div className="px-3 py-1.5 bg-violet-600 text-white text-xs rounded-lg">Subscribe</div>
        </div>
      </div>
    );
  }
  if (component.componentType === "Stats") {
    const items = (props.items as Array<{ label: string; value: string }>) ?? [];
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className="flex gap-6 justify-center flex-wrap">
          {items.slice(0, 4).map((s, i) => (
            <div key={i} className="text-center">
              <div className={cn("text-2xl font-extrabold", text)}>{s.value}</div>
              <div className={cn("text-xs", muted)}>{s.label}</div>
            </div>
          ))}
          {items.length === 0 && <div className={cn("text-xs", muted)}>Add stats in properties</div>}
        </div>
      </div>
    );
  }
  if (component.componentType === "VideoEmbed") {
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("text-center font-bold mb-3", text)}>{(props.title as string) || "Featured Video"}</div>
        <div className={cn("rounded-xl border aspect-video flex items-center justify-center", card)}>
          <div className="text-3xl">▶️</div>
        </div>
      </div>
    );
  }
  if (component.componentType === "Banner") {
    return (
      <div className="py-3 px-6 bg-violet-600 text-center text-xs font-medium text-white truncate">
        {(props.text as string) || "Announcement banner"}
      </div>
    );
  }
  if (component.componentType === "Separator") {
    return (
      <div className={cn("py-6 px-6 flex items-center justify-center", bg)}>
        <hr className="flex-1 border-zinc-700" />
        <span className={cn("px-3 text-xs", muted)}>Separator</span>
        <hr className="flex-1 border-zinc-700" />
      </div>
    );
  }
  if (component.componentType === "BlogPosts") {
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("font-bold text-center mb-4", text)}>{(props.title as string) || "Blog Posts"}</div>
        <div className="grid grid-cols-3 gap-2">
          {["Getting Started", "New Features", "API Guide"].map((t, i) => (
            <div key={i} className={cn("rounded-lg border p-3", card)}>
              <div className="text-base mb-1">📝</div>
              <div className={cn("text-xs font-medium truncate", text)}>{t}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (component.componentType === "Team") {
    const members = (props.members as Array<{ name: string }>) ?? [];
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("font-bold text-center mb-4", text)}>{(props.title as string) || "Team"}</div>
        <div className="flex gap-3 justify-center">
          {(members.length > 0 ? members.slice(0, 3) : [{ name: "Alex" }, { name: "Jordan" }, { name: "Sam" }]).map((m, i) => (
            <div key={i} className="text-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center mx-auto mb-1">
                <span className="text-white text-sm font-bold">{m.name.charAt(0)}</span>
              </div>
              <div className={cn("text-xs truncate", muted)}>{m.name}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (component.componentType === "ImageGrid") {
    return (
      <div className={cn("py-8 px-6", bg)}>
        <div className={cn("font-bold text-center mb-4", text)}>{(props.title as string) || "Gallery"}</div>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn("aspect-square rounded-lg border flex items-center justify-center", card)}>
              <span className="text-2xl">🖼️</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (component.componentType === "Footer") {
    return (
      <div className={cn("py-6 px-8 border-t", darkMode ? "border-zinc-700" : "border-zinc-200", bg)}>
        <div className="flex items-center justify-between">
          <div className={cn("font-bold text-sm", text)}>{(props.brand as string) || "Surge"}</div>
          <div className="flex gap-3">
            {["Privacy", "Terms"].map((l, i) => (
              <span key={i} className={cn("text-xs", muted)}>{l}</span>
            ))}
          </div>
        </div>
        <div className={cn("text-xs mt-2", muted)}>{(props.copyright as string) || "© 2026 Surge."}</div>
      </div>
    );
  }
  const libItem = COMPONENT_LIBRARY.find((c) => c.type === component.componentType);
  return (
    <div className={cn("py-10 px-8 text-center", bg)}>
      <div className="text-3xl mb-2">{libItem?.icon ?? "📦"}</div>
      <div className={cn("font-semibold", text)}>{libItem?.label ?? component.componentType}</div>
      <div className={cn("text-xs mt-1", muted)}>{libItem?.description}</div>
    </div>
  );
}

function CanvasDropZone({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas-drop-zone" });
  return (
    <div
      ref={setNodeRef}
      className={cn("min-h-full transition-colors duration-200", isOver && "ring-2 ring-violet-500/40 ring-inset")}
    >
      {children}
    </div>
  );
}

function LibraryDraggable({ item }: { item: typeof COMPONENT_LIBRARY[number] }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `library-${item.type}` });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors cursor-grab active:cursor-grabbing group",
        isDragging && "opacity-40"
      )}
      title={item.description}
    >
      <span className="text-base shrink-0">{item.icon}</span>
      <span className="flex-1 text-xs">{item.label}</span>
      <GripVertical className="w-3 h-3 text-zinc-600 group-hover:text-violet-400 transition-colors shrink-0" />
    </div>
  );
}

function SortableCard({ component, isSelected, onSelect, onRemove, darkMode }: {
  component: ComponentDef;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  darkMode: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: component.id });
  const libItem = COMPONENT_LIBRARY.find((c) => c.type === component.componentType);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.3 : 1 }}
      className={cn(
        "relative group rounded-xl border-2 cursor-pointer transition-all overflow-hidden",
        isSelected ? "border-violet-500 ring-1 ring-violet-500/20" : "border-transparent hover:border-zinc-600"
      )}
      onClick={onSelect}
    >
      {/* Section type label */}
      <div className="absolute left-2 top-2 z-10 flex items-center gap-1.5">
        <div
          {...attributes}
          {...listeners}
          className="opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-100 transition-opacity p-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4" />
        </div>
        <span className="bg-zinc-900/80 border border-zinc-700/50 text-zinc-400 text-[10px] px-1.5 py-0.5 rounded font-mono opacity-0 group-hover:opacity-100 transition-opacity">
          {libItem?.icon} {libItem?.label ?? component.componentType}
        </span>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute right-2 top-2 z-10 w-6 h-6 rounded bg-red-500/10 text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 flex items-center justify-center transition-all"
      >
        <X className="w-3 h-3" />
      </button>
      <SectionPreview component={component} darkMode={darkMode} />
    </div>
  );
}

function SortableLayerItem({ id, label, icon, isSelected, onSelect, onRemove }: {
  id: string;
  label: string;
  icon: string;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      onClick={onSelect}
      className={cn(
        "flex items-center gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer group transition-colors",
        isSelected ? "bg-violet-600/20 text-violet-300" : "hover:bg-zinc-800 text-zinc-400"
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-3 h-3" />
      </div>
      <span className="text-sm shrink-0">{icon}</span>
      <span className="text-xs flex-1 truncate">{label}</span>
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="shrink-0 w-4 h-4 rounded text-zinc-600 hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
      >
        <X className="w-2.5 h-2.5" />
      </button>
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
  const [tab, setTab] = useState<"text" | "image">("text");
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<Record<string, unknown> | null>(null);
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  // Image generation state
  const [imgPrompt, setImgPrompt] = useState("");
  const [imgLoading, setImgLoading] = useState(false);
  const [generatedImgUrl, setGeneratedImgUrl] = useState<string | null>(null);
  const [imgField, setImgField] = useState<string>("");
  const { toast } = useToast();

  // Find image fields in the component props
  const imageFields = Object.keys(component.propsJson ?? {}).filter((k) =>
    k.toLowerCase().includes("image") || k.toLowerCase().includes("img") ||
    k.toLowerCase().includes("src") || k.toLowerCase().includes("background") ||
    k.toLowerCase().includes("photo") || k.toLowerCase().includes("url")
  );

  const handleGenerateImage = async () => {
    if (!imgPrompt.trim()) return;
    setImgLoading(true);
    setGeneratedImgUrl(null);
    try {
      const encoded = encodeURIComponent(imgPrompt.trim());
      const url = `https://image.pollinations.ai/prompt/${encoded}?width=800&height=450&nologo=true&seed=${Date.now()}`;
      // Pre-load the image to confirm it loads
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image load failed"));
        img.src = url;
      });
      setGeneratedImgUrl(url);
    } catch {
      toast({ description: "Image generation failed. Try a different prompt.", variant: "destructive" });
    } finally {
      setImgLoading(false);
    }
  };

  const handleAcceptImage = () => {
    if (!generatedImgUrl || !imgField) return;
    onApply({ ...component.propsJson, [imgField]: generatedImgUrl });
    onClose();
  };

  const handleGenerate = async () => {
    if (!goal.trim()) return;
    setLoading(true);
    setSuggestion(null);
    setAccepted({});
    try {
      const body = {
        model: "openai",
        messages: [
          {
            role: "system",
            content: `You are a web page content editor. Given a component type and its current props, suggest improved props JSON based on the user's goal. Return ONLY valid JSON with the updated props object. Only include fields that should change.`
          },
          {
            role: "user",
            content: `Component: ${component.componentType}\nCurrent props: ${JSON.stringify(component.propsJson, null, 2)}\n\nGoal: ${goal}\n\nReturn only the JSON object with suggested updated props.`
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
        const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
        setSuggestion(parsed);
        const allAccepted: Record<string, boolean> = {};
        Object.keys(parsed).forEach((k) => { allAccepted[k] = true; });
        setAccepted(allAccepted);
      } else {
        toast({ description: "Could not parse AI suggestion", variant: "destructive" });
      }
    } catch {
      toast({ description: "AI request failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleApplyAccepted = () => {
    if (!suggestion) return;
    const patch: Record<string, unknown> = { ...component.propsJson };
    Object.entries(suggestion).forEach(([k, v]) => {
      if (accepted[k]) patch[k] = v;
    });
    onApply(patch);
    onClose();
  };

  const diffFields = suggestion ? Object.keys(suggestion) : [];
  const acceptedCount = Object.values(accepted).filter(Boolean).length;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-violet-400" />
            <span className="font-semibold text-zinc-200">AI Assist — {component.componentType}</span>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-800 px-5 shrink-0">
          <button
            onClick={() => setTab("text")}
            className={cn("px-3 py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors", tab === "text" ? "border-violet-500 text-violet-400" : "border-transparent text-zinc-500 hover:text-zinc-300")}
          >
            Text &amp; Copy
          </button>
          <button
            onClick={() => setTab("image")}
            className={cn("px-3 py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors", tab === "image" ? "border-violet-500 text-violet-400" : "border-transparent text-zinc-500 hover:text-zinc-300")}
          >
            Generate Image
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === "image" ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Image field to update</label>
                {imageFields.length > 0 ? (
                  <select
                    value={imgField || imageFields[0]}
                    onChange={(e) => setImgField(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    {imageFields.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs text-zinc-500 bg-zinc-800/50 rounded-lg px-3 py-2">
                    No image fields detected. The generated URL will be applied to <code className="text-violet-400">imageUrl</code>.
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Image prompt</label>
                <textarea
                  value={imgPrompt}
                  onChange={(e) => setImgPrompt(e.target.value)}
                  rows={2}
                  placeholder="e.g. Professional team of developers collaborating in a modern office, cinematic lighting"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>
              <button
                onClick={() => void handleGenerateImage()}
                disabled={imgLoading || !imgPrompt.trim()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm rounded-lg transition-colors"
              >
                {imgLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {imgLoading ? "Generating image…" : "Generate Image"}
              </button>
              {generatedImgUrl && (
                <div className="space-y-3">
                  <img
                    src={generatedImgUrl}
                    alt="AI generated"
                    className="w-full rounded-lg border border-zinc-700 object-cover max-h-64"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleAcceptImage}
                      className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm rounded-lg transition-colors font-medium"
                    >
                      Accept &amp; Apply
                    </button>
                    <button
                      onClick={() => { setGeneratedImgUrl(null); setImgPrompt(""); }}
                      className="px-4 py-2 text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
                    >
                      Discard
                    </button>
                    <button
                      onClick={() => void handleGenerateImage()}
                      disabled={imgLoading}
                      className="px-4 py-2 text-violet-400 hover:text-violet-300 text-sm transition-colors disabled:opacity-50"
                    >
                      Regenerate
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={2}
            placeholder="e.g. Make the headline more urgent and focus on enterprise users. Change the CTA to 'Book a Demo'."
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 resize-none"
          />

          <button
            onClick={handleGenerate}
            disabled={loading || !goal.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm rounded-lg transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Generating…" : "Generate Suggestion"}
          </button>

          {suggestion && diffFields.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs text-zinc-400 font-medium">Field-level diff — accept or reject each change</div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { const a: Record<string, boolean> = {}; diffFields.forEach((k) => { a[k] = true; }); setAccepted(a); }}
                    className="text-[10px] text-green-400 hover:text-green-300 transition-colors"
                  >Accept all</button>
                  <span className="text-zinc-700">·</span>
                  <button
                    onClick={() => { const a: Record<string, boolean> = {}; diffFields.forEach((k) => { a[k] = false; }); setAccepted(a); }}
                    className="text-[10px] text-red-400 hover:text-red-300 transition-colors"
                  >Reject all</button>
                </div>
              </div>
              <div className="rounded-xl border border-zinc-700 overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-zinc-800 border-b border-zinc-700">
                    <tr>
                      <th className="text-left px-3 py-2 text-zinc-500 font-medium w-1/5">Field</th>
                      <th className="text-left px-3 py-2 text-zinc-500 font-medium w-2/5">Current</th>
                      <th className="text-left px-3 py-2 text-zinc-500 font-medium w-2/5">Suggested</th>
                      <th className="px-3 py-2 w-16" />
                    </tr>
                  </thead>
                  <tbody>
                    {diffFields.map((key) => {
                      const cur = component.propsJson[key];
                      const sug = suggestion[key];
                      const isAccepted = accepted[key] ?? true;
                      const curStr = typeof cur === "object" ? JSON.stringify(cur) : String(cur ?? "—");
                      const sugStr = typeof sug === "object" ? JSON.stringify(sug) : String(sug ?? "—");
                      return (
                        <tr key={key} className={cn("border-b border-zinc-800 last:border-0", isAccepted ? "bg-green-950/20" : "bg-zinc-900/50")}>
                          <td className="px-3 py-2 text-zinc-300 font-mono">{key}</td>
                          <td className="px-3 py-2 text-zinc-500 max-w-0 truncate">
                            <span className="block truncate">{curStr}</span>
                          </td>
                          <td className="px-3 py-2 text-green-400 font-medium max-w-0 truncate">
                            <span className="block truncate">{sugStr}</span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1 justify-end">
                              <button
                                onClick={() => setAccepted((a) => ({ ...a, [key]: true }))}
                                title="Accept"
                                className={cn("w-5 h-5 rounded flex items-center justify-center text-[10px] transition-colors", isAccepted ? "bg-green-500 text-white" : "bg-zinc-700 text-zinc-500 hover:bg-green-600 hover:text-white")}
                              >✓</button>
                              <button
                                onClick={() => setAccepted((a) => ({ ...a, [key]: false }))}
                                title="Reject"
                                className={cn("w-5 h-5 rounded flex items-center justify-center text-[10px] transition-colors", !isAccepted ? "bg-red-500 text-white" : "bg-zinc-700 text-zinc-500 hover:bg-red-600 hover:text-white")}
                              >✗</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleApplyAccepted}
                  disabled={acceptedCount === 0}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-40 text-white text-sm rounded-lg transition-colors font-medium"
                >
                  Apply {acceptedCount} accepted change{acceptedCount !== 1 ? "s" : ""}
                </button>
                <button onClick={() => setSuggestion(null)} className="px-4 py-2 text-zinc-500 hover:text-zinc-300 text-sm transition-colors">
                  Discard
                </button>
              </div>
            </div>
          )}
          </>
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
  const [publishIssues, setPublishIssues] = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState("");
  const [showSeo, setShowSeo] = useState(false);
  const [deviceMode, setDeviceMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewTheme, setPreviewTheme] = useState<"dark" | "light">("dark");
  const [librarySearch, setLibrarySearch] = useState("");
  const [previewKey, setPreviewKey] = useState(0);
  const lastVersionIdRef = useRef<number | null>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const previewUrl = `${BASE}/preview/${pageId}?embed=1&t=${previewKey}`;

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

  const sendPreviewUpdate = React.useCallback(() => {
    if (!iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage({
      type: "PREVIEW_UPDATE",
      theme: previewTheme,
      components: components.map((c) => ({
        id: c.id,
        componentType: c.componentType,
        sortOrder: c.sortOrder,
        propsJson: c.propsJson,
      })),
    }, "*");
  }, [components, previewTheme]);

  useEffect(() => {
    sendPreviewUpdate();
  }, [components, sendPreviewUpdate]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === "PREVIEW_READY") {
        sendPreviewUpdate();
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [sendPreviewUpdate]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragStart = (event: DragStartEvent) => setActiveId(event.active.id as string);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    const activeId = String(active.id);
    if (activeId.startsWith("library-")) {
      const type = activeId.replace("library-", "");
      const newComp: ComponentDef = {
        id: nanoid(),
        componentType: type,
        sortOrder: components.length,
        propsJson: DEFAULT_PROPS[type] ?? {},
      };
      if (over && !String(over.id).startsWith("library-")) {
        const insertIdx = components.findIndex((c) => c.id === over.id);
        setComponents((prev) => {
          const next = [...prev];
          next.splice(insertIdx >= 0 ? insertIdx : next.length, 0, newComp);
          return next.map((c, i) => ({ ...c, sortOrder: i }));
        });
      } else {
        setComponents((prev) => [...prev, { ...newComp, sortOrder: prev.length }]);
      }
      setSelectedId(newComp.id);
      return;
    }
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
    setPreviewKey((k) => k + 1);
  };

  const handleRollback = async (versionId: number) => {
    await rollbackMut.mutateAsync({ pageId, versionId });
    toast({ description: "Rolled back to selected version" });
    setShowVersions(false);
    lastVersionIdRef.current = null;
  };

  const handlePublishWithValidation = () => {
    const issues: string[] = [];
    if (components.length === 0) {
      issues.push("Page has no components");
    } else {
      // Check required text fields per component type
      const REQUIRED_FIELDS: Record<string, string[]> = {
        Hero: ["headline"],
        Features: ["title"],
        CTA: ["headline", "ctaText"],
        Pricing: ["title"],
        Testimonials: ["title"],
        Stats: [],
        Footer: [],
        Navbar: [],
        BlogPosts: ["title"],
        Team: ["title"],
        ImageGrid: [],
      };
      // Image fields that should have non-empty URLs
      const IMAGE_FIELDS = ["imageUrl", "backgroundImage", "image", "src", "photo", "coverImage", "img"];

      for (const comp of components) {
        const requiredFields = REQUIRED_FIELDS[comp.componentType] ?? [];
        for (const field of requiredFields) {
          const val = comp.propsJson?.[field];
          if (!val || String(val).trim() === "") {
            issues.push(`${comp.componentType}: "${field}" is empty`);
          }
        }
        // Check image fields — warn if they contain placeholder/broken values
        for (const imgField of IMAGE_FIELDS) {
          const val = comp.propsJson?.[imgField];
          if (val !== undefined && val !== null && String(val).trim() !== "" && String(val).startsWith("http") === false) {
            issues.push(`${comp.componentType}: "${imgField}" appears to be an invalid URL`);
          }
        }
      }
    }
    if (issues.length > 0) {
      setPublishIssues(issues);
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
            <h2 className="text-lg font-bold text-white mb-2">Review Before Publishing</h2>
            <p className="text-zinc-400 text-sm mb-4">
              {publishIssues.length === 1 && publishIssues[0] === "Page has no components"
                ? "This page has no components. Publishing an empty page will clear any existing content."
                : "The following issues were found. You can publish anyway or go back to fix them."}
            </p>
            <div className="space-y-2 mb-5 max-h-48 overflow-y-auto">
              {publishIssues.map((issue, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-400 bg-amber-500/10 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {issue}
                </div>
              ))}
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
            <a
              href={`${BASE}/p/${pageData?.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-600 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" /> Open in Tab
            </a>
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

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
        <div className="flex gap-4 flex-1 min-h-0">
          {/* Left: Component Library + Page Layers */}
          <div className="w-52 shrink-0 bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col overflow-hidden">
            {/* Library section */}
            <div className="px-3 py-2.5 border-b border-zinc-800 shrink-0">
              <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Add Component</div>
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search…"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <div className="overflow-y-auto p-2 border-b border-zinc-800" style={{ maxHeight: "40%" }}>
              {(() => {
                const filtered = COMPONENT_LIBRARY.filter((item) =>
                  librarySearch === "" ||
                  item.label.toLowerCase().includes(librarySearch.toLowerCase()) ||
                  item.description.toLowerCase().includes(librarySearch.toLowerCase())
                );
                const categories = Array.from(new Set(filtered.map((i) => i.category)));
                if (filtered.length === 0) {
                  return <div className="text-xs text-zinc-600 text-center py-4">No matches</div>;
                }
                return categories.map((cat) => (
                  <div key={cat} className="mb-2">
                    <div className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest px-1 mb-1">{cat}</div>
                    <div className="space-y-0.5">
                      {filtered.filter((i) => i.category === cat).map((item) => (
                        <div key={item.type} className="relative group/lib">
                          <LibraryDraggable item={item} />
                          <button
                            onClick={() => addComponent(item.type)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded bg-violet-600/20 text-violet-400 hover:bg-violet-600/40 items-center justify-center hidden group-hover/lib:flex transition-all"
                            title={`Add ${item.label}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
            {/* Page Layers section — sortable list of added components */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="px-3 py-2 border-b border-zinc-800 shrink-0">
                <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Page Layers</div>
              </div>
              <div className="flex-1 overflow-y-auto p-1">
                {components.length === 0 ? (
                  <div className="text-xs text-zinc-600 text-center py-6">No sections yet — add a component above</div>
                ) : (
                  <SortableContext items={components.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-0.5">
                      {components.map((comp) => {
                        const libItem = COMPONENT_LIBRARY.find((l) => l.type === comp.componentType);
                        const isSelected = selectedId === comp.id;
                        return (
                          <SortableLayerItem
                            key={comp.id}
                            id={comp.id}
                            label={libItem?.label ?? comp.componentType}
                            icon={libItem?.icon ?? "📦"}
                            isSelected={isSelected}
                            onSelect={() => setSelectedId(comp.id)}
                            onRemove={() => removeComponent(comp.id)}
                          />
                        );
                      })}
                    </div>
                  </SortableContext>
                )}
              </div>
            </div>
          </div>

          {/* Center: Live Page Canvas (iframe always visible) */}
          <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setDeviceMode("desktop")}
                  title="Desktop"
                  className={cn("p-1.5 rounded transition-colors", deviceMode === "desktop" ? "text-violet-400 bg-violet-500/10" : "text-zinc-600 hover:text-zinc-400")}
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDeviceMode("tablet")}
                  title="Tablet"
                  className={cn("p-1.5 rounded transition-colors", deviceMode === "tablet" ? "text-violet-400 bg-violet-500/10" : "text-zinc-600 hover:text-zinc-400")}
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDeviceMode("mobile")}
                  title="Mobile"
                  className={cn("p-1.5 rounded transition-colors", deviceMode === "mobile" ? "text-violet-400 bg-violet-500/10" : "text-zinc-600 hover:text-zinc-400")}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
                <div className="w-px h-4 bg-zinc-700 mx-1" />
                <button
                  onClick={() => setPreviewTheme((t) => t === "dark" ? "light" : "dark")}
                  title={previewTheme === "dark" ? "Switch to light" : "Switch to dark"}
                  className="p-1.5 rounded text-zinc-600 hover:text-zinc-400 transition-colors"
                >
                  {previewTheme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="text-[10px] text-zinc-500">{components.length} section{components.length !== 1 ? "s" : ""} · live preview</div>
            </div>

            {/* Live iframe — always the primary edit canvas */}
            <div className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
              {components.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-zinc-600 py-20">
                  <div className="text-4xl mb-3">📄</div>
                  <div className="text-sm font-medium text-zinc-500">Empty page</div>
                  <div className="text-xs mt-1">Click + in the left panel to add your first component</div>
                </div>
              ) : (
                <div className={cn(
                  "flex-1 flex justify-center overflow-hidden",
                )}>
                  <div className={cn(
                    "w-full h-full transition-all duration-300",
                    deviceMode === "tablet" ? "max-w-2xl" : deviceMode === "mobile" ? "max-w-sm" : "max-w-full"
                  )}>
                    <iframe
                      ref={iframeRef}
                      key={previewKey}
                      src={previewUrl}
                      title="Live Page Preview"
                      className="w-full h-full border-0"
                      sandbox="allow-scripts allow-same-origin allow-forms"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Properties + Version History */}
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
                    {versions?.map((v: { id: number; status: string; createdAt: string; publisherName?: string | null; publisherEmail?: string | null }, i: number) => (
                      <div key={v.id} className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                        <div>
                          <div className="text-xs text-zinc-300">v{versions.length - i}</div>
                          <div className="text-[10px] text-zinc-500">{new Date(v.createdAt).toLocaleString()}</div>
                          {(v.publisherName ?? v.publisherEmail) && (
                            <div className="text-[10px] text-zinc-600 truncate max-w-[110px]">
                              {v.publisherName ?? v.publisherEmail}
                            </div>
                          )}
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
        </div>
        <DragOverlay>
          {activeId?.startsWith("library-") && (() => {
            const type = activeId.replace("library-", "");
            const libItem = COMPONENT_LIBRARY.find((c) => c.type === type);
            return (
              <div className="bg-zinc-900 border-2 border-violet-500 rounded-xl shadow-2xl opacity-95 pointer-events-none text-xs px-4 py-2.5 flex items-center gap-2 text-zinc-200 font-medium">
                <span className="text-base">{libItem?.icon}</span> {libItem?.label}
              </div>
            );
          })()}
          {activeId && !activeId.startsWith("library-") && (() => {
            const comp = components.find((c) => c.id === activeId);
            if (!comp) return null;
            return (
              <div className="opacity-80 rounded-xl shadow-2xl overflow-hidden border-2 border-violet-500 pointer-events-none" style={{ width: 400 }}>
                <SectionPreview component={comp} darkMode={previewTheme === "dark"} />
              </div>
            );
          })()}
        </DragOverlay>
        </DndContext>
      </div>
    </AdminLayout>
  );
}
