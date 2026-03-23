import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useAdminPage } from "@/hooks/use-admin";
import { PageRenderer, type PageComponent } from "@/components/page-renderer";
import { Loader2 } from "lucide-react";

export function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const pageId = parseInt(id ?? "0");
  const { data, isLoading, isError } = useAdminPage(pageId);
  const [liveComponents, setLiveComponents] = useState<PageComponent[] | null>(null);
  const [previewTheme, setPreviewTheme] = useState<"dark" | "light">("dark");
  const isEmbed = searchParams.get("embed") === "1";

  useEffect(() => {
    const root = document.documentElement;
    if (previewTheme === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
      document.body.style.backgroundColor = "#09090b";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
      document.body.style.backgroundColor = "#ffffff";
    }
  }, [previewTheme]);

  useEffect(() => {
    if (!isEmbed) return;
    const handler = (event: MessageEvent) => {
      if (
        event.data &&
        event.data.type === "PREVIEW_UPDATE" &&
        Array.isArray(event.data.components)
      ) {
        setLiveComponents(event.data.components as PageComponent[]);
        if (event.data.theme === "light" || event.data.theme === "dark") {
          setPreviewTheme(event.data.theme as "dark" | "light");
        }
      }
    };
    window.addEventListener("message", handler);
    if (window.parent !== window) {
      window.parent.postMessage({ type: "PREVIEW_READY", pageId }, "*");
    }
    return () => window.removeEventListener("message", handler);
  }, [isEmbed, pageId]);

  if (!liveComponents && isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    );
  }

  if (!liveComponents && (isError || !data)) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-zinc-400">
        Page not found
      </div>
    );
  }

  const components: PageComponent[] = liveComponents
    ?? (data?.components ?? []).map(
        (c: { componentType: string; sortOrder: number; propsJson: Record<string, unknown>; id?: number }) => ({
          id: c.id,
          componentType: c.componentType,
          sortOrder: c.sortOrder,
          propsJson: c.propsJson ?? {},
        })
      );

  return (
    <div className="preview-root">
      {isEmbed && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-violet-900/80 backdrop-blur-sm border-b border-violet-500/20 px-4 py-1.5 flex items-center gap-2 text-xs text-violet-300 pointer-events-none select-none">
          <span className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
          Live Preview — {liveComponents ? "live edit" : (data?.title ?? "Page")}
        </div>
      )}
      {!isEmbed && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-violet-900/80 backdrop-blur-sm border-b border-violet-500/20 px-4 py-1.5 flex items-center gap-2 text-xs text-violet-300 pointer-events-none select-none">
          <span className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
          Preview mode — {data?.title ?? "Page"}
        </div>
      )}
      <div className="pt-8">
        {components.length === 0 ? (
          <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-600 gap-3">
            <div className="text-4xl">📄</div>
            <div className="text-sm">No sections yet</div>
          </div>
        ) : (
          <PageRenderer components={components} />
        )}
      </div>
    </div>
  );
}
