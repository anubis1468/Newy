import { useState } from "react";
import { AppLayout } from "@/components/layout";
import { Search as SearchIcon, MessageSquare, Clock } from "lucide-react";
import { useListConversations, Conversation } from "@workspace/api-client-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function SearchPage() {
  const [query, setQuery] = useState("");
  const { data: conversations } = useListConversations();

  const filtered = query.trim().length > 0
    ? (conversations ?? []).filter((c: Conversation) =>
        c.title?.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  return (
    <AppLayout>
      <div className="flex flex-col h-full max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Search</h1>

        <div className="relative mb-6">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-2xl text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
          />
        </div>

        {query.trim().length === 0 && (
          <div className="text-center text-muted-foreground py-16">
            <SearchIcon className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">Search your conversations</p>
            <p className="text-sm mt-1">Type to find past chats by title</p>
          </div>
        )}

        {query.trim().length > 0 && filtered.length === 0 && (
          <div className="text-center text-muted-foreground py-16">
            <p className="text-lg font-medium">No results for "{query}"</p>
            <p className="text-sm mt-1">Try a different search term</p>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="space-y-1">
            {filtered.map((conv: Conversation) => (
              <Link
                key={conv.id}
                to={`/chat/${conv.id}`}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-accent hover:border-border/50 transition-all group"
                )}
              >
                <MessageSquare className="w-5 h-5 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{conv.title || "Untitled"}</p>
                </div>
                <Clock className="w-4 h-4 text-muted-foreground/50 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
