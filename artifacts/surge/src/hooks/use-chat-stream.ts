import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetConversationQueryKey, getListConversationsQueryKey } from "@workspace/api-client-react";

export interface StreamMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function useChatStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState("");
  const queryClient = useQueryClient();

  const streamMessage = useCallback(async (
    conversationId: number, 
    payload: { content: string, model: string, isPrivate?: boolean, attachmentText?: string | null, attachmentImageBase64?: string | null }
  ) => {
    setIsStreaming(true);
    setStreamedContent("");

    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error("Failed to send message");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                setStreamedContent((prev) => prev + data.content);
              }
              if (data.done) {
                // Invalidate queries to refresh actual message list
                queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(conversationId) });
                queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
              }
            } catch (e) {
              console.warn("Failed to parse SSE line", line);
            }
          }
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
      throw error;
    } finally {
      setIsStreaming(false);
    }
  }, [queryClient]);

  return { isStreaming, streamedContent, streamMessage };
}
