import { useState, useEffect } from "react";
import { useDesignSettings, useSaveDesignSettings } from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import { Save, RotateCcw, Palette } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DEFAULTS: Record<string, string> = {
  "color.primary": "#8b5cf6",
  "color.background": "#09090b",
  "color.surface": "#18181b",
  "color.border": "#27272a",
  "color.text.primary": "#fafafa",
  "color.text.secondary": "#a1a1aa",
  "font.heading": "Inter",
  "font.body": "Inter",
  "button.radius": "medium",
};

const FONT_OPTIONS = ["Inter", "Poppins", "Roboto", "Montserrat", "Lato", "Open Sans", "Nunito", "Raleway", "DM Sans", "Sora"];
const RADIUS_OPTIONS = ["none", "small", "medium", "large", "full"];

function ColorRow({ label, settingKey, value, onChange }: {
  label: string;
  settingKey: string;
  value: string;
  onChange: (key: string, val: string) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-zinc-800 last:border-0">
      <div>
        <div className="text-sm text-zinc-200">{label}</div>
        <div className="text-xs text-zinc-500 font-mono">{settingKey}</div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-zinc-400 font-mono">{value}</span>
        <div className="relative">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(settingKey, e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
          <div
            className="w-8 h-8 rounded-lg border-2 border-zinc-600 cursor-pointer shadow-sm"
            style={{ backgroundColor: value }}
          />
        </div>
      </div>
    </div>
  );
}

export function AdminDesign() {
  const { data: settings, isLoading } = useDesignSettings();
  const saveMut = useSaveDesignSettings();
  const { toast } = useToast();
  const [local, setLocal] = useState<Record<string, string>>(DEFAULTS);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (settings) {
      setLocal({ ...DEFAULTS, ...settings });
    }
  }, [settings]);

  const update = (key: string, val: string) => {
    setLocal((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const handleSave = async () => {
    await saveMut.mutateAsync(local);
    toast({ description: "Design settings saved" });
    setDirty(false);
  };

  const handleDiscardChanges = () => {
    setLocal({ ...DEFAULTS, ...(settings ?? {}) });
    setDirty(false);
  };

  const handleResetToDefaults = () => {
    setLocal({ ...DEFAULTS });
    setDirty(true);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Design System</h1>
            <p className="text-zinc-400 text-sm mt-1">Global visual settings for the entire platform</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleResetToDefaults}
              className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
              title="Reset all values to factory defaults"
            >
              <RotateCcw className="w-4 h-4" /> Reset to Defaults
            </button>
            {dirty && (
              <button
                onClick={handleDiscardChanges}
                className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <RotateCcw className="w-4 h-4" /> Discard Changes
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saveMut.isPending || !dirty}
              className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" />
              {saveMut.isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        {/* Preview */}
        <div
          className="rounded-xl p-5 border"
          style={{
            backgroundColor: local["color.surface"],
            borderColor: local["color.border"],
          }}
        >
          <h3 className="text-sm font-semibold mb-3" style={{ color: local["color.text.primary"], fontFamily: local["font.heading"] }}>
            Preview
          </h3>
          <p className="text-xs mb-4" style={{ color: local["color.text.secondary"], fontFamily: local["font.body"] }}>
            This is how your color scheme looks on a card component.
          </p>
          <button
            className="px-4 py-2 text-sm text-white font-medium"
            style={{
              backgroundColor: local["color.primary"],
              borderRadius: local["button.radius"] === "none" ? 0 : local["button.radius"] === "small" ? 4 : local["button.radius"] === "large" ? 12 : local["button.radius"] === "full" ? 9999 : 8,
            }}
          >
            Action Button
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Colors */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-violet-400" />
                <h2 className="text-sm font-semibold text-zinc-300">Colors</h2>
              </div>
              <ColorRow label="Primary / Accent" settingKey="color.primary" value={local["color.primary"]} onChange={update} />
              <ColorRow label="Page Background" settingKey="color.background" value={local["color.background"]} onChange={update} />
              <ColorRow label="Surface / Card" settingKey="color.surface" value={local["color.surface"]} onChange={update} />
              <ColorRow label="Border" settingKey="color.border" value={local["color.border"]} onChange={update} />
              <ColorRow label="Primary Text" settingKey="color.text.primary" value={local["color.text.primary"]} onChange={update} />
              <ColorRow label="Secondary Text" settingKey="color.text.secondary" value={local["color.text.secondary"]} onChange={update} />
            </div>

            {/* Typography */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4">Typography</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-zinc-200">Heading Font</div>
                    <div className="text-xs text-zinc-500 font-mono">font.heading</div>
                  </div>
                  <select
                    value={local["font.heading"]}
                    onChange={(e) => update("font.heading", e.target.value)}
                    className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-zinc-200">Body Font</div>
                    <div className="text-xs text-zinc-500 font-mono">font.body</div>
                  </div>
                  <select
                    value={local["font.body"]}
                    onChange={(e) => update("font.body", e.target.value)}
                    className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4">Buttons</h2>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-zinc-200">Button Radius</div>
                  <div className="text-xs text-zinc-500 font-mono">button.radius</div>
                </div>
                <div className="flex gap-2">
                  {RADIUS_OPTIONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => update("button.radius", r)}
                      className={`px-3 py-1.5 text-xs border transition-colors ${
                        local["button.radius"] === r
                          ? "border-violet-500 text-violet-400 bg-violet-500/10"
                          : "border-zinc-700 text-zinc-400 hover:border-zinc-500"
                      }`}
                      style={{ borderRadius: r === "none" ? 0 : r === "small" ? 4 : r === "large" ? 12 : r === "full" ? 9999 : 6 }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
