import { useState, useRef, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout";
import { useGetConversation, useCreateConversation, useCreateCheckout, Message, getGetConversationQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useChatStream } from "@/hooks/use-chat-stream";
import { useAppContext } from "@/hooks/use-app-context";
import { Paperclip, Mic, ArrowUp, X, Sparkles, Code, PenTool, Search as SearchIcon, FileText, Loader2, Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface UploadedFile {
  type: "image" | "text";
  content: string;
  mimeType: string;
  filename: string;
}

export function ChatPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const conversationId = id ? parseInt(id, 10) : null;

  const [input, setInput] = useState("");
  const { model, setModel, isPrivate, setIsPrivate } = useAppContext();
  const { user } = useAuth();
  const [showUpgradeHint, setShowUpgradeHint] = useState(false);
  const checkoutMutation = useCreateCheckout();
  const [attachment, setAttachment] = useState<UploadedFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isLoading } = useGetConversation(conversationId || 0, { query: { queryKey: getGetConversationQueryKey(conversationId || 0), enabled: !!conversationId } });
  const createMutation = useCreateConversation();
  const { isStreaming, streamedContent, streamMessage } = useChatStream();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, streamedContent]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) {
        const err = await res.json() as { error?: string };
        console.error("Upload failed:", err.error);
        return;
      }

      const data = await res.json() as UploadedFile;
      setAttachment(data);
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachment) || isStreaming) return;

    const userText = input.trim() || (attachment ? `[File: ${attachment.filename}]` : "");
    const attachmentImageBase64 = attachment?.type === "image" ? attachment.content : null;
    const attachmentText = attachment?.type === "text" ? attachment.content.slice(0, 50000) : null;

    setInput("");
    setAttachment(null);

    let activeId = conversationId;

    if (!activeId) {
      const title = (input.trim() || attachment?.filename || "New conversation").slice(0, 40);
      const newConv = await createMutation.mutateAsync({ data: { title } });
      activeId = newConv.id;
      navigate(`/chat/${newConv.id}`, { replace: true });
    }

    if (activeId) {
      try {
        await streamMessage(activeId, {
          content: userText,
          model,
          isPrivate,
          attachmentImageBase64,
          attachmentText,
        });
      } catch {
        // Error already logged in useChatStream hook
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isNew = !conversationId;

  const suggestions = [
    { icon: PenTool, text: "Write a polite decline email" },
    { icon: Code, text: "Explain React hooks to a beginner" },
    { icon: Sparkles, text: "Brainstorm startup names" },
    { icon: SearchIcon, text: "Analyze this dataset" },
  ];

  return (
    <AppLayout>
      <div className="flex flex-col h-full relative">

        <div className="flex-1 overflow-y-auto pb-40 px-4 sm:px-8">
          {isNew && !isStreaming ? (
            <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto mt-[-10vh]">
              <motion.img
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                src={`${import.meta.env.BASE_URL}images/logo.png`}
                alt="Surge"
                className="w-20 h-20 rounded-full shadow-2xl mb-8 border border-border/50"
              />
              <motion.h1
                initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
                className="text-4xl font-bold tracking-tight mb-12 text-center"
              >
                What's on your mind?
              </motion.h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {suggestions.map((s, i) => (
                  <motion.button
                    initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.05 }}
                    key={i}
                    onClick={() => { setInput(s.text); setTimeout(handleSend, 50); }}
                    className="flex items-center gap-3 p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/50 transition-colors text-left group"
                  >
                    <div className="p-2 rounded-full bg-background group-hover:bg-accent transition-colors">
                      <s.icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <span className="text-sm font-medium">{s.text}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-8 space-y-6">
              {conversation?.messages?.map((msg: Message) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  key={msg.id}
                  className={cn(
                    "flex w-full",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div className={cn(
                    "max-w-[85%] rounded-3xl px-5 py-3.5",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground ml-auto"
                      : "bg-transparent text-foreground pl-0"
                  )}>
                    {msg.role === "assistant" && (
                      <div className="flex items-center gap-2 mb-2">
                        <img src={`${import.meta.env.BASE_URL}images/logo.png`} className="w-5 h-5 rounded-full" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Surge</span>
                      </div>
                    )}
                    <div className={cn(msg.role === "assistant" && "markdown-body text-base")}>
                      {msg.role === "assistant" ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}

              {isStreaming && (
                <div className="flex w-full justify-start">
                  <div className="max-w-[85%] rounded-3xl py-3.5 pl-0">
                    <div className="flex items-center gap-2 mb-2">
                      <img src={`${import.meta.env.BASE_URL}images/logo.png`} className="w-5 h-5 rounded-full" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Surge</span>
                    </div>
                    <div className="markdown-body text-base">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamedContent}</ReactMarkdown>
                      <span className="inline-block w-2 h-4 ml-1 bg-foreground animate-pulse align-middle rounded-sm" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Upgrade hint */}
        {showUpgradeHint && (
          <div className="absolute bottom-[120px] left-0 right-0 px-4 flex justify-center z-10">
            <div className="flex items-center gap-3 bg-primary/10 border border-primary/30 text-primary rounded-2xl px-4 py-2.5 text-sm shadow-lg max-w-md">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Expert &amp; Deep Think require <strong>SuperSurge</strong>.</span>
              <button
                onClick={async () => {
                  try {
                    const res = await checkoutMutation.mutateAsync();
                    window.location.href = res.url;
                  } catch {
                    setShowUpgradeHint(false);
                  }
                }}
                disabled={checkoutMutation.isPending}
                className="underline font-semibold whitespace-nowrap hover:opacity-80 disabled:opacity-60"
              >
                {checkoutMutation.isPending ? "Loading..." : "Upgrade"}
              </button>
              <button onClick={() => setShowUpgradeHint(false)} className="ml-auto shrink-0 hover:opacity-70"><X className="w-4 h-4" /></button>
            </div>
          </div>
        )}

        {/* Floating Input Bar */}
        <div className="absolute bottom-6 left-0 right-0 px-4 flex justify-center pointer-events-none">
          <div className="w-full max-w-3xl bg-card border border-border/60 rounded-[2rem] shadow-2xl p-2 pointer-events-auto flex flex-col focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 transition-all duration-300">

            {attachment && (
              <div className="flex items-center gap-2 px-4 pt-2 pb-1">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-accent rounded-xl text-sm max-w-full overflow-hidden">
                  <FileText className="w-4 h-4 shrink-0 text-primary" />
                  <span className="truncate text-xs font-medium">{attachment.filename}</span>
                  <button
                    onClick={() => setAttachment(null)}
                    className="ml-1 p-0.5 rounded-full hover:bg-background/50 transition-colors shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Surge..."
              className="w-full bg-transparent border-none resize-none outline-none px-4 py-3 max-h-48 min-h-[52px] scrollbar-hide text-base placeholder:text-muted-foreground"
              rows={1}
              style={{ height: "auto" }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = `${Math.min(target.scrollHeight, 200)}px`;
              }}
            />
            <div className="flex items-center justify-between px-2 pb-1 pt-1 gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.txt,.md,.csv"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-full transition-colors disabled:opacity-50"
                  title="Attach file"
                >
                  {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
                </button>
                <Link to="/voice" className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-full transition-colors block" title="Voice input">
                  <Mic className="w-5 h-5" />
                </Link>
                {/* Model selector */}
                {(() => {
                  const isFreePlan = !user || user.plan === "free";
                  const models = [
                    { value: "auto", label: "Auto", paid: false },
                    { value: "fast", label: "Fast", paid: false },
                    { value: "expert", label: "Expert", paid: true },
                    { value: "heavy", label: "Deep Think", paid: true },
                  ] as const;
                  return (
                    <div className="flex items-center gap-0.5 bg-background border border-border rounded-full p-0.5">
                      {models.map((m) => {
                        const locked = m.paid && isFreePlan;
                        return (
                          <button
                            key={m.value}
                            type="button"
                            onClick={() => locked ? setShowUpgradeHint(true) : setModel(m.value)}
                            title={locked ? "Upgrade to SuperSurge to use this model" : m.label}
                            className={cn(
                              "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                              model === m.value && !locked
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground hover:bg-accent",
                              locked && "opacity-60"
                            )}
                          >
                            {locked && <Lock className="w-2.5 h-2.5" />}
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
                {/* Private mode toggle */}
                <button
                  type="button"
                  onClick={() => setIsPrivate(!isPrivate)}
                  title={isPrivate ? "Private mode on — responses won't be saved" : "Enable private mode"}
                  className={cn(
                    "flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full border transition-colors",
                    isPrivate
                      ? "bg-amber-500/10 border-amber-500/50 text-amber-500"
                      : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <Lock className="w-3.5 h-3.5" />
                  {isPrivate ? "Private" : "Public"}
                </button>
              </div>
              <button
                onClick={handleSend}
                disabled={(!input.trim() && !attachment) || isStreaming}
                className={cn(
                  "p-2 rounded-full flex items-center justify-center transition-all duration-300 shrink-0",
                  (input.trim() || attachment) && !isStreaming
                    ? "bg-primary text-primary-foreground shadow-md hover:scale-105"
                    : "bg-accent text-muted-foreground opacity-50 cursor-not-allowed"
                )}
              >
                <ArrowUp className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
