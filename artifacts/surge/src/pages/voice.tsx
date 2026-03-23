import { AppLayout } from "@/components/layout";
import { useVoiceRecognition } from "@/hooks/use-voice-recognition";
import { Mic, Square, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useCreateConversation } from "@workspace/api-client-react";
import { useLocation } from "wouter";

export function VoicePage() {
  const { isRecording, transcript, toggleRecording, isSupported } = useVoiceRecognition();
  const [isSending, setIsSending] = useState(false);
  const createMutation = useCreateConversation();
  const [, setLocation] = useLocation();

  const handleSendToChat = async () => {
    if (!transcript.trim()) return;
    setIsSending(true);
    try {
      // Simplified: create conv, then we'd normally stream, but here we just redirect
      // and let the chat page handle initial state if we passed it via state, 
      // but to keep it simple, we just create it and redirect.
      const newConv = await createMutation.mutateAsync({ 
        data: { title: transcript.slice(0, 40) } 
      });
      // In a real implementation, we'd fire the first message here before redirecting.
      setLocation(`/chat/${newConv.id}`);
    } finally {
      setIsSending(false);
    }
  };

  if (!isSupported) {
    return (
      <AppLayout>
        <div className="h-full flex items-center justify-center p-8 text-center">
          <div>
            <Mic className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h2 className="text-xl font-semibold mb-2">Voice Not Supported</h2>
            <p className="text-muted-foreground">Your browser does not support the Web Speech API.</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="h-full flex flex-col items-center justify-center p-6 relative">
        <div className="flex-1 w-full flex flex-col items-center justify-center max-w-2xl mx-auto">
          
          <div className="relative mb-16 flex items-center justify-center">
            {/* Animated rings when recording */}
            <AnimatePresence>
              {isRecording && (
                <>
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1.5, opacity: [0.5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                    className="absolute inset-0 rounded-full bg-destructive/20"
                  />
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 2, opacity: [0.3, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                    className="absolute inset-0 rounded-full bg-destructive/10"
                  />
                </>
              )}
            </AnimatePresence>

            <button
              onClick={toggleRecording}
              className={cn(
                "relative z-10 w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300",
                isRecording 
                  ? "bg-destructive text-destructive-foreground scale-110" 
                  : "bg-card border-2 border-border/50 text-foreground hover:border-primary/50 hover:bg-accent"
              )}
            >
              {isRecording ? <Square className="w-10 h-10 fill-current" /> : <Mic className="w-12 h-12" />}
            </button>
          </div>

          <div className="text-center h-32 flex flex-col items-center">
            <h2 className={cn("text-2xl font-semibold transition-colors duration-500", isRecording ? "text-destructive" : "text-foreground")}>
              {isRecording ? "Listening..." : "Tap to speak"}
            </h2>
            
            {isRecording && (
              <div className="flex items-center gap-1.5 mt-6 h-8">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="w-1.5 bg-destructive rounded-full animate-wave" />
                ))}
              </div>
            )}
          </div>

          <div className="w-full max-w-xl mt-8">
            <div className={cn(
              "min-h-32 p-6 rounded-3xl border transition-all duration-500",
              transcript ? "border-primary/30 bg-primary/5 shadow-inner" : "border-transparent bg-transparent",
              isRecording && "border-destructive/30 bg-destructive/5"
            )}>
              <p className="text-lg md:text-xl text-center leading-relaxed font-medium opacity-90">
                {transcript || (isRecording ? "" : "Your transcript will appear here.")}
              </p>
            </div>

            <AnimatePresence>
              {transcript && !isRecording && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 flex justify-center"
                >
                  <button 
                    onClick={handleSendToChat}
                    disabled={isSending}
                    className="flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-2xl font-semibold shadow-xl hover:shadow-primary/20 hover:-translate-y-1 transition-all disabled:opacity-50"
                  >
                    {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Send to Chat"}
                    {!isSending && <ArrowRight className="w-5 h-5" />}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </AppLayout>
  );
}
