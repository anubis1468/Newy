import { useState } from "react";
import { AppLayout } from "@/components/layout";
import { Sparkles, Download, Copy, LayoutTemplate, X, Image as ImageIcon, Video, Wand2, Search as SearchIcon, Loader2, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const TEMPLATES = [
  { name: "Cinematic Lighting", seed: 101 },
  { name: "Cyberpunk City", seed: 202 },
  { name: "Watercolor Portrait", seed: 303 },
  { name: "3D Chibi Character", seed: 404 },
  { name: "Neon Synthwave", seed: 505 },
  { name: "Minimalist Sketch", seed: 606 },
];

function ImageWithFallback({ src, alt, className, loading }: { src: string; alt: string; className?: string; loading?: "lazy" | "eager" }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  return (
    <div className="relative w-full h-full">
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-card animate-pulse">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/80 gap-2">
          <ImageOff className="w-8 h-8 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Failed to load</span>
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={cn(className, status !== "loaded" && "opacity-0")}
        loading={loading}
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
      />
    </div>
  );
}

export function ImaginePage() {
  const [activeTab, setActiveTab] = useState<"discover"|"featured">("discover");
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
  const [mode, setMode] = useState<"image"|"video">("image");
  const [ratio, setRatio] = useState("1:1");
  const [quality, setQuality] = useState<"standard"|"hd">("standard");
  const [style, setStyle] = useState<"vivid"|"natural"|"anime">("vivid");
  const [videoRatio, setVideoRatio] = useState("16:9");
  const [videoDuration, setVideoDuration] = useState<"3s"|"5s"|"10s">("5s");
  const [videoQuality, setVideoQuality] = useState<"480p"|"720p"|"1080p">("720p");
  const [lastPrompt, setLastPrompt] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const discoverImages = Array.from({ length: 12 }).map((_, i) => 
    `https://image.pollinations.ai/prompt/masterpiece%20digital%20art%20concept?seed=${1000 + i}&width=400&height=400&nologo=true`
  );

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    const currentPrompt = prompt.trim();
    setIsGenerating(true);
    setImageLoading(true);
    setImageError(false);
    setGeneratedImage(null);
    setGeneratedVideo(null);
    setLastPrompt(currentPrompt);

    if (mode === "video") {
      const encodedPrompt = encodeURIComponent(currentPrompt);
      const qualityScale = videoQuality === "480p" ? 0.5 : videoQuality === "1080p" ? 1.5 : 1;
      let vWidth = Math.round(1280 * qualityScale), vHeight = Math.round(720 * qualityScale);
      if (videoRatio === "9:16") { vWidth = Math.round(720 * qualityScale); vHeight = Math.round(1280 * qualityScale); }
      if (videoRatio === "1:1") { vWidth = Math.round(720 * qualityScale); vHeight = Math.round(720 * qualityScale); }
      const pollinationsVideoUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${vWidth}&height=${vHeight}&seed=${Math.floor(Math.random() * 10000)}&nologo=true`;
      try {
        const res = await fetch(`/api/imagine/video?prompt=${encodedPrompt}&ratio=${videoRatio}&duration=${videoDuration}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json() as { url: string };
          setGeneratedVideo(data.url);
        } else {
          setGeneratedImage(pollinationsVideoUrl);
        }
      } catch {
        setGeneratedImage(pollinationsVideoUrl);
      }
    } else {
      let width = 1024, height = 1024;
      if (ratio === "16:9") { width = 1024; height = 576; }
      if (ratio === "2:3") { width = 768; height = 1152; }
      const enhance = quality === "hd" ? "&enhance=true" : "";
      const styleParam = style !== "vivid" ? `&model=${style}` : "";
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(currentPrompt)}?width=${width}&height=${height}&nologo=true&seed=${Math.floor(Math.random() * 10000)}${enhance}${styleParam}`;
      setGeneratedImage(url);
    }

    setIsGenerating(false);
    setPrompt("");
  };

  return (
    <AppLayout>
      <div className="h-full flex flex-col relative pb-32">
        <div className="flex justify-center pt-6 pb-2">
          <div className="flex bg-card border border-border/50 rounded-full p-1 shadow-sm">
            <button 
              onClick={() => setActiveTab("discover")}
              className={cn("px-6 py-2 rounded-full text-sm font-semibold transition-all", activeTab === "discover" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground")}
            >
              Discover
            </button>
            <button 
              onClick={() => setActiveTab("featured")}
              className={cn("px-6 py-2 rounded-full text-sm font-semibold transition-all", activeTab === "featured" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground")}
            >
              Featured
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          <div className="max-w-7xl mx-auto">
            
            {activeTab === "featured" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2"><Sparkles className="w-6 h-6 text-primary"/> Featured Templates</h2>
                <div className="flex overflow-x-auto gap-4 pb-8 scrollbar-hide snap-x">
                  {TEMPLATES.map((tpl) => (
                    <div key={tpl.seed} className="snap-center shrink-0 w-72 group cursor-pointer relative">
                      <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-border/50 shadow-xl relative">
                        <ImageWithFallback 
                          src={`https://image.pollinations.ai/prompt/${encodeURIComponent(tpl.name)}?seed=${tpl.seed}&width=512&height=768&nologo=true`} 
                          alt={tpl.name}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                        <div className="absolute bottom-0 left-0 right-0 p-5">
                          <h3 className="font-bold text-lg text-white mb-1">{tpl.name}</h3>
                          <button 
                            onClick={() => { setPrompt(tpl.name); document.getElementById('prompt-input')?.focus(); }}
                            className="text-xs font-semibold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md px-3 py-1.5 rounded-full transition-colors flex items-center gap-1 w-max"
                          >
                            <LayoutTemplate className="w-3 h-3" /> Use Template
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "discover" && (
              <div className="animate-in fade-in duration-500">
                <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                  {discoverImages.map((src, i) => (
                    <div key={i} className="break-inside-avoid rounded-2xl overflow-hidden border border-border/30 group relative aspect-square">
                      <ImageWithFallback src={src} alt={`Discover art ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                        <button onClick={() => { setGeneratedImage(src); setImageLoading(true); }} className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/40 transition-colors">
                          <SearchIcon className="w-5 h-5 text-white" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        <div className="absolute bottom-6 left-0 right-0 px-4 flex justify-center pointer-events-none">
          <div className="w-full max-w-4xl bg-card border border-border/60 rounded-[2rem] shadow-2xl p-2 pointer-events-auto flex flex-col focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 transition-all duration-300">
            
            <div className="flex items-center justify-between px-4 pt-2 pb-1">
              <div className="flex bg-background rounded-full p-0.5 border border-border/50">
                <button onClick={() => setMode('image')} className={cn("px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors", mode === 'image' ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}><ImageIcon className="w-3.5 h-3.5"/> Image</button>
                <button onClick={() => setMode('video')} className={cn("px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors", mode === 'video' ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}><Video className="w-3.5 h-3.5"/> Video</button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {mode === 'image' && (
                  <>
                    <div className="flex gap-1">
                      {['1:1', '16:9', '2:3'].map(r => (
                        <button key={r} onClick={() => setRatio(r)} className={cn("px-2 py-1 rounded-md text-xs font-medium border transition-colors", ratio === r ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{r}</button>
                      ))}
                    </div>
                    <div className="w-px h-4 bg-border/50" />
                    <div className="flex gap-1">
                      {(['standard', 'hd'] as const).map(q => (
                        <button key={q} onClick={() => setQuality(q)} className={cn("px-2 py-1 rounded-md text-xs font-medium border transition-colors capitalize", quality === q ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{q === 'hd' ? 'HD' : 'Standard'}</button>
                      ))}
                    </div>
                    <div className="w-px h-4 bg-border/50" />
                    <div className="flex gap-1">
                      {(['vivid', 'natural', 'anime'] as const).map(s => (
                        <button key={s} onClick={() => setStyle(s)} className={cn("px-2 py-1 rounded-md text-xs font-medium border transition-colors capitalize", style === s ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{s}</button>
                      ))}
                    </div>
                  </>
                )}
                {mode === 'video' && (
                  <>
                    <div className="flex gap-1">
                      {(['16:9', '9:16', '1:1'] as const).map(r => (
                        <button key={r} onClick={() => setVideoRatio(r)} className={cn("px-2 py-1 rounded-md text-xs font-medium border transition-colors", videoRatio === r ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{r}</button>
                      ))}
                    </div>
                    <div className="w-px h-4 bg-border/50" />
                    <div className="flex gap-1">
                      {(['3s', '5s', '10s'] as const).map(d => (
                        <button key={d} onClick={() => setVideoDuration(d)} className={cn("px-2 py-1 rounded-md text-xs font-medium border transition-colors", videoDuration === d ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{d}</button>
                      ))}
                    </div>
                    <div className="w-px h-4 bg-border/50" />
                    <div className="flex gap-1">
                      {(['480p', '720p', '1080p'] as const).map(q => (
                        <button key={q} onClick={() => setVideoQuality(q)} className={cn("px-2 py-1 rounded-md text-xs font-medium border transition-colors", videoQuality === q ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{q}</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            <form onSubmit={handleGenerate} className="flex relative items-end">
              <textarea
                id="prompt-input"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={mode === 'image' ? "Imagine a futuristic city..." : "Describe a video scene..."}
                className="w-full bg-transparent border-none resize-none outline-none px-4 py-3 min-h-[52px] scrollbar-hide text-base placeholder:text-muted-foreground"
                rows={2}
              />
              <button 
                type="submit"
                disabled={!prompt.trim() || isGenerating}
                className={cn(
                  "m-2 p-3 rounded-full flex items-center justify-center transition-all duration-300 shrink-0",
                  prompt.trim() && !isGenerating 
                    ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg hover:scale-105" 
                    : "bg-accent text-muted-foreground opacity-50 cursor-not-allowed"
                )}
              >
                {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              </button>
            </form>
          </div>
        </div>

        <AnimatePresence>
          {(generatedImage || generatedVideo) && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-12"
            >
              <div className="relative max-w-5xl w-full h-full flex flex-col items-center justify-center">
                <button
                  onClick={() => { setGeneratedImage(null); setGeneratedVideo(null); setImageLoading(false); setImageError(false); }}
                  className="absolute top-4 right-4 p-3 bg-card border border-border rounded-full hover:bg-accent transition-colors z-10"
                >
                  <X className="w-6 h-6" />
                </button>
                
                <motion.div 
                  initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
                  className="relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl max-h-[80vh] flex items-center justify-center bg-card/50 min-w-[300px] min-h-[300px]"
                >
                  {generatedVideo ? (
                    <video
                      src={generatedVideo}
                      className="max-w-full max-h-full object-contain"
                      controls
                      autoPlay
                      loop
                    />
                  ) : (
                    <>
                      {imageLoading && !imageError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                          <Loader2 className="w-10 h-10 text-primary animate-spin" />
                          <p className="text-sm text-muted-foreground">Generating image...</p>
                        </div>
                      )}
                      {imageError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                          <ImageOff className="w-12 h-12 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">Image failed to load</p>
                          <button
                            onClick={() => { setImageError(false); setImageLoading(true); setGeneratedImage(generatedImage!.replace(/[&?]_t=\d+/, "") + `&_t=${Date.now()}`); }}
                            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90"
                          >
                            Retry
                          </button>
                        </div>
                      )}
                      <img 
                        src={generatedImage!} 
                        className={cn("max-w-full max-h-full object-contain transition-opacity duration-300", (imageLoading || imageError) ? "opacity-0" : "opacity-100")}
                        onLoad={() => { setImageLoading(false); setImageError(false); }}
                        onError={() => { setImageLoading(false); setImageError(true); }}
                      />
                    </>
                  )}
                </motion.div>

                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="mt-8 flex gap-3 flex-wrap justify-center">
                  <a
                    href={generatedVideo ?? generatedImage ?? "#"}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold shadow-lg hover:opacity-90"
                  >
                    <Download className="w-4 h-4" /> Download
                  </a>
                  <button
                    onClick={() => { navigator.clipboard.writeText(generatedVideo ?? generatedImage ?? ""); }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-card border border-border text-foreground rounded-xl font-semibold shadow-sm hover:bg-accent"
                  >
                    <Copy className="w-4 h-4" /> Copy Link
                  </button>
                  <button
                    onClick={() => {
                      const url = generatedVideo ?? generatedImage ?? "";
                      if (navigator.share) {
                        navigator.share({ title: "Generated by Surge", url }).catch(() => navigator.clipboard.writeText(url));
                      } else {
                        navigator.clipboard.writeText(url);
                      }
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-card border border-border text-foreground rounded-xl font-semibold shadow-sm hover:bg-accent"
                  >
                    <Sparkles className="w-4 h-4" /> Share
                  </button>
                  {lastPrompt && (
                    <button
                      onClick={() => {
                        setGeneratedImage(null);
                        setGeneratedVideo(null);
                        setImageLoading(false);
                        setImageError(false);
                        setPrompt(lastPrompt);
                        document.getElementById("prompt-input")?.focus();
                      }}
                      className="flex items-center gap-2 px-5 py-2.5 bg-card border border-border text-foreground rounded-xl font-semibold shadow-sm hover:bg-accent"
                    >
                      <LayoutTemplate className="w-4 h-4" /> Use as Template
                    </button>
                  )}
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
