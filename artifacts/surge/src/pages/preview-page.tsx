import { useParams, useSearchParams } from "react-router-dom";
import { useAdminPage } from "@/hooks/use-admin";
import { PageRenderer } from "@/components/page-renderer";
import { Loader2 } from "lucide-react";

export function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const pageId = parseInt(id ?? "0");
  const { data, isLoading, isError } = useAdminPage(pageId);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-zinc-400">
        Page not found
      </div>
    );
  }

  const components = (data.components ?? []).map(
    (c: { componentType: string; sortOrder: number; propsJson: Record<string, unknown>; id?: number }) => ({
      id: c.id,
      componentType: c.componentType,
      sortOrder: c.sortOrder,
      propsJson: c.propsJson ?? {},
    })
  );

  const _ = searchParams; // available for future theme/device mode

  return (
    <div className="preview-root">
      <div className="fixed top-0 left-0 right-0 z-50 bg-violet-900/80 backdrop-blur-sm border-b border-violet-500/20 px-4 py-1.5 flex items-center gap-2 text-xs text-violet-300 pointer-events-none select-none">
        <span className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
        Preview mode — {data.title}
      </div>
      <div className="pt-8">
        <PageRenderer components={components} />
      </div>
    </div>
  );
}
