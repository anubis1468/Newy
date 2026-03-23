import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageRenderer } from "@/components/page-renderer";
import { Loader2 } from "lucide-react";

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchPublicPage(slug: string) {
  const res = await fetch(`${BASE_URL}/api/pages/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Not found" }));
    throw new Error(err.error ?? "Page not found");
  }
  return res.json();
}

export function PublicPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["public-page", slug],
    queryFn: () => fetchPublicPage(slug ?? ""),
    enabled: Boolean(slug),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4 text-center px-6">
        <div className="text-6xl">404</div>
        <h1 className="text-2xl font-bold text-white">Page Not Found</h1>
        <p className="text-zinc-400 max-w-sm">
          {error instanceof Error ? error.message : "This page doesn't exist or hasn't been published yet."}
        </p>
        <a href="/" className="mt-4 px-6 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm font-medium transition-colors">
          Go Home
        </a>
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

  return <PageRenderer components={components} />;
}
