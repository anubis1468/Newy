import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export type PageComponent = {
  id?: number | string;
  componentType: string;
  sortOrder: number;
  propsJson: Record<string, unknown>;
};

function str(v: unknown, fallback = ""): string {
  return v != null && v !== "" ? String(v) : fallback;
}

function HeroSection({ props }: { props: Record<string, unknown> }) {
  return (
    <section className="relative min-h-[88vh] flex items-center justify-center bg-gradient-to-br from-violet-950 via-zinc-950 to-black overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.15)_0%,transparent_60%)]" />
      <div className="relative z-10 text-center max-w-5xl px-6 py-24">
        {!!props.badge && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-400 text-xs font-medium mb-6">
            {str(props.badge)}
          </div>
        )}
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight tracking-tight">
          {str(props.headline, "Powerful AI at Your Fingertips")}
        </h1>
        <p className="text-xl md:text-2xl text-zinc-400 mb-12 max-w-2xl mx-auto leading-relaxed">
          {str(props.subtext, "The most advanced AI assistant for everything you need.")}
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <a
            href={str(props.ctaPrimary, "#")}
            className="px-8 py-4 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40"
          >
            {str(props.ctaPrimaryLabel, "Get Started Free")}
          </a>
          {!!props.ctaSecondaryLabel && (
            <a
              href={str(props.ctaSecondary, "#")}
              className="px-8 py-4 border border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white font-semibold rounded-xl transition-all duration-200"
            >
              {str(props.ctaSecondaryLabel, "Learn More")}
            </a>
          )}
        </div>
        {Array.isArray(props.stats) && (props.stats as unknown[]).length > 0 && (
          <div className="flex flex-wrap gap-8 justify-center mt-16 pt-12 border-t border-zinc-800">
            {(props.stats as Array<{ label: string; value: string }>).map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-bold text-violet-400">{s.value}</div>
                <div className="text-sm text-zinc-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const FEATURE_ICONS = ["⚡", "🧠", "🔒", "🌐", "📊", "🎨", "🔧", "💡", "🚀", "✨", "🎯", "🛡️"];

function FeaturesSection({ props }: { props: Record<string, unknown> }) {
  const features = Array.isArray(props.features)
    ? (props.features as Array<{ title: string; description: string; icon?: string }>)
    : [
        { title: "Lightning Fast", description: "Responses in milliseconds with our optimized inference pipeline.", icon: "⚡" },
        { title: "Deeply Intelligent", description: "State-of-the-art models for nuanced understanding and generation.", icon: "🧠" },
        { title: "Fully Private", description: "Your data is encrypted end-to-end and never used for training.", icon: "🔒" },
        { title: "Multi-Modal", description: "Text, images, voice — seamlessly integrated in one powerful interface.", icon: "🌐" },
        { title: "Rich Analytics", description: "Track usage, insights, and productivity gains with detailed reports.", icon: "📊" },
        { title: "Beautiful Design", description: "A clean, focused interface that gets out of your way.", icon: "🎨" },
      ];

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6">
        {!!props.label && (
          <div className="text-center mb-4">
            <span className="text-xs font-semibold text-violet-400 uppercase tracking-widest">{str(props.label)}</span>
          </div>
        )}
        <h2 className="text-4xl md:text-5xl font-bold text-white text-center mb-4">
          {str(props.headline, "Everything You Need")}
        </h2>
        <p className="text-lg text-zinc-400 text-center mb-16 max-w-2xl mx-auto">
          {str(props.subtext, "Built for power users and teams who demand the best.")}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-700 transition-colors group">
              <div className="text-3xl mb-4">{f.icon ?? FEATURE_ICONS[i % FEATURE_ICONS.length]}</div>
              <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingSection({ props }: { props: Record<string, unknown> }) {
  const plans = Array.isArray(props.plans)
    ? (props.plans as Array<{ name: string; price: string; description: string; features: string[]; highlighted?: boolean; cta?: string }>)
    : [
        {
          name: "Free",
          price: "$0",
          description: "Great for individuals getting started.",
          features: ["10 messages/day", "Basic AI models", "Web access"],
          cta: "Start for Free",
        },
        {
          name: "Pro",
          price: "$19/mo",
          description: "Unlimited AI for professionals.",
          features: ["Unlimited messages", "All premium models", "Priority support", "Voice mode", "File uploads"],
          highlighted: true,
          cta: "Start Pro Trial",
        },
        {
          name: "Team",
          price: "$49/mo",
          description: "Collaboration tools for teams.",
          features: ["Everything in Pro", "5 team seats", "Admin dashboard", "Analytics", "SSO"],
          cta: "Contact Sales",
        },
      ];

  return (
    <section className="py-24 bg-black">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-bold text-white text-center mb-4">
          {str(props.headline, "Simple, Transparent Pricing")}
        </h2>
        <p className="text-lg text-zinc-400 text-center mb-16 max-w-xl mx-auto">
          {str(props.subtext, "Start free, upgrade when you need more power.")}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {plans.map((plan, i) => (
            <div key={i} className={cn(
              "rounded-2xl border p-8 flex flex-col",
              plan.highlighted
                ? "bg-violet-600/10 border-violet-500 relative"
                : "bg-zinc-900 border-zinc-800"
            )}>
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-violet-600 text-white text-xs font-semibold px-3 py-1 rounded-full">Most Popular</span>
                </div>
              )}
              <div className="mb-6">
                <div className="text-sm font-semibold text-zinc-400 mb-1">{plan.name}</div>
                <div className="text-4xl font-bold text-white mb-2">{plan.price}</div>
                <p className="text-zinc-400 text-sm">{plan.description}</p>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-zinc-300">
                    <span className="text-violet-400 mt-0.5 shrink-0">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href="#"
                className={cn(
                  "block text-center py-3 px-6 rounded-xl font-semibold text-sm transition-all duration-200",
                  plan.highlighted
                    ? "bg-violet-600 hover:bg-violet-500 text-white"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                )}
              >
                {plan.cta ?? "Get Started"}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection({ props }: { props: Record<string, unknown> }) {
  const testimonials = Array.isArray(props.testimonials)
    ? (props.testimonials as Array<{ quote: string; name: string; title?: string; avatar?: string }>)
    : [
        { quote: "Surge completely changed how I work. I'm 3x more productive and my code quality has never been better.", name: "Alex Chen", title: "Senior Engineer @ Stripe" },
        { quote: "The best AI assistant I've ever used. It actually understands context and gives genuinely useful answers.", name: "Maria Santos", title: "Product Designer @ Figma" },
        { quote: "We rolled it out to our entire team and within a week productivity metrics were off the charts.", name: "James Wilson", title: "Engineering Lead @ Vercel" },
      ];

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-bold text-white text-center mb-4">
          {str(props.headline, "Loved by Builders")}
        </h2>
        <p className="text-lg text-zinc-400 text-center mb-16">
          {str(props.subtext, "Join thousands of professionals who've made Surge their daily driver.")}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <div className="text-zinc-400 text-sm leading-relaxed mb-6">"{t.quote}"</div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {t.name[0]}
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{t.name}</div>
                  {t.title && <div className="text-xs text-zinc-500">{t.title}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection({ props }: { props: Record<string, unknown> }) {
  return (
    <section className="py-24 bg-gradient-to-br from-violet-950 via-zinc-950 to-black">
      <div className="max-w-3xl mx-auto px-6 text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
          {str(props.headline, "Ready to Supercharge Your Workflow?")}
        </h2>
        <p className="text-xl text-zinc-400 mb-10">
          {str(props.subtext, "Start free. No credit card required. Upgrade anytime.")}
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <a
            href={str(props.ctaPrimary, "#")}
            className="px-8 py-4 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-violet-500/25"
          >
            {str(props.ctaPrimaryLabel, "Get Started Free")}
          </a>
          {!!props.ctaSecondaryLabel && (
            <a
              href={str(props.ctaSecondary, "#")}
              className="px-8 py-4 border border-zinc-700 text-zinc-300 hover:border-zinc-500 font-semibold rounded-xl transition-all duration-200"
            >
              {str(props.ctaSecondaryLabel)}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function FAQSection({ props }: { props: Record<string, unknown> }) {
  const [openIdx, setOpenIdx] = React.useState<number | null>(null);
  const faqs = Array.isArray(props.faqs)
    ? (props.faqs as Array<{ question: string; answer: string }>)
    : [
        { question: "Is there a free plan?", answer: "Yes! The free plan gives you 10 messages per day with access to our base models." },
        { question: "Can I cancel anytime?", answer: "Absolutely. No contracts, no commitments. Cancel from your account settings at any time." },
        { question: "What AI models do you use?", answer: "We use GPT-4o, Mistral, DeepSeek R1, and our own fine-tuned variants depending on your plan." },
        { question: "Is my data private?", answer: "Yes. We encrypt all data in transit and at rest. We never use your conversations to train models." },
      ];

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-3xl mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-bold text-white text-center mb-4">
          {str(props.headline, "Frequently Asked Questions")}
        </h2>
        <p className="text-zinc-400 text-center mb-12">{str(props.subtext, "")}</p>
        <div className="space-y-3">
          {faqs.map((f, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-zinc-800/50 transition-colors"
              >
                <span className="text-sm font-medium text-white">{f.question}</span>
                <span className="text-zinc-500 ml-4 shrink-0">{openIdx === i ? "−" : "+"}</span>
              </button>
              {openIdx === i && (
                <div className="px-6 pb-4 text-sm text-zinc-400 leading-relaxed">{f.answer}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsletterSection({ props }: { props: Record<string, unknown> }) {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);

  return (
    <section className="py-24 bg-black">
      <div className="max-w-xl mx-auto px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
          {str(props.headline, "Stay in the Loop")}
        </h2>
        <p className="text-zinc-400 mb-8">
          {str(props.subtext, "Get product updates, AI tips, and early access to new features.")}
        </p>
        {sent ? (
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl px-6 py-4 text-violet-400 font-medium">
            ✓ You're subscribed!
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-violet-500 transition-colors"
            />
            <button
              onClick={() => email && setSent(true)}
              className="px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl text-sm transition-colors shrink-0"
            >
              {str(props.buttonLabel, "Subscribe")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function StatsSection({ props }: { props: Record<string, unknown> }) {
  const liveData = !!props.liveData;
  const [liveStats, setLiveStats] = useState<{ users: number; messages: number; conversations: number } | null>(null);

  useEffect(() => {
    if (!liveData) return;
    const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
    fetch(`${BASE}/api/public/platform-stats`)
      .then((r) => r.json())
      .then((d) => setLiveStats(d))
      .catch(() => null);
  }, [liveData]);

  const computedStats = (() => {
    if (liveData && liveStats) {
      return [
        { label: "Registered Users", value: Number(liveStats.users).toLocaleString(), description: "and growing" },
        { label: "Messages Sent", value: Number(liveStats.messages).toLocaleString(), description: "across all models" },
        { label: "Conversations", value: Number(liveStats.conversations).toLocaleString(), description: "started to date" },
        { label: "Uptime", value: "99.9%", description: "guaranteed SLA" },
      ];
    }
    if (Array.isArray(props.stats) && (props.stats as unknown[]).length > 0) {
      return props.stats as Array<{ label: string; value: string; description?: string }>;
    }
    return [
      { label: "Active Users", value: "50K+", description: "and growing every day" },
      { label: "Messages Sent", value: "10M+", description: "across all models" },
      { label: "Uptime", value: "99.9%", description: "guaranteed SLA" },
      { label: "Models Available", value: "12+", description: "and counting" },
    ];
  })();

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-white text-center mb-4">
          {str(props.headline, "Built at Scale")}
        </h2>
        <p className="text-zinc-400 text-center mb-16">{str(props.subtext, "")}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {computedStats.map((s, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-violet-400 mb-2">{s.value}</div>
              <div className="text-sm font-semibold text-white mb-1">{s.label}</div>
              {s.description && <div className="text-xs text-zinc-500">{s.description}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function VideoEmbedSection({ props }: { props: Record<string, unknown> }) {
  const url = str(props.url, "");
  const embedUrl = url.includes("youtube.com/watch?v=")
    ? url.replace("watch?v=", "embed/")
    : url.includes("youtu.be/")
    ? url.replace("youtu.be/", "www.youtube.com/embed/")
    : url;

  return (
    <section className="py-24 bg-black">
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-white text-center mb-4">
          {str(props.headline, "See It in Action")}
        </h2>
        <p className="text-zinc-400 text-center mb-12">{str(props.subtext, "")}</p>
        <div className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-violet-600/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">▶</span>
                </div>
                <div className="text-zinc-500 text-sm">Add a YouTube or Vimeo URL in the video URL field</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function BannerSection({ props }: { props: Record<string, unknown> }) {
  return (
    <div className="bg-violet-600 py-3 px-6 text-center">
      <span className="text-white font-medium text-sm">
        {str(props.text, "🎉 New feature launched — try it now!")}
      </span>
      {!!props.ctaLabel && (
        <a href={str(props.ctaUrl, "#")} className="ml-4 underline text-white/80 hover:text-white text-sm">
          {str(props.ctaLabel)}
        </a>
      )}
    </div>
  );
}

function SeparatorSection({ props }: { props: Record<string, unknown> }) {
  return (
    <div className={cn("w-full", str(props.spacing, "py-12"), str(props.bg, "bg-zinc-950"))}>
      {!!props.showLine && <hr className="border-zinc-800 max-w-6xl mx-auto" />}
    </div>
  );
}

function BlogPostsSection({ props }: { props: Record<string, unknown> }) {
  const posts = Array.isArray(props.posts) && (props.posts as unknown[]).length > 0
    ? (props.posts as Array<{ title: string; excerpt?: string; date?: string; author?: string; image?: string; url?: string }>)
    : [
        { title: "Getting Started with Surge AI", excerpt: "Learn how to harness the power of AI for your daily workflow.", date: "Mar 2026", author: "Surge Team", url: "#" },
        { title: "New Models Available", excerpt: "We've added three new state-of-the-art models to the platform.", date: "Feb 2026", author: "Surge Team", url: "#" },
        { title: "Building with the API", excerpt: "A deep dive into integrating Surge's API into your own apps.", date: "Jan 2026", author: "Surge Team", url: "#" },
      ];

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-white text-center mb-4">
          {str(props.title, "Latest from the Blog")}
        </h2>
        <p className="text-zinc-400 text-center mb-14">{str(props.subtitle, "")}</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {posts.map((post, i) => (
            <a key={i} href={str(post.url ?? "", "#")} className="group block bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-violet-500/40 transition-all duration-200">
              {post.image && (
                <div className="aspect-video bg-zinc-800 overflow-hidden">
                  <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
              )}
              {!post.image && (
                <div className="aspect-video bg-gradient-to-br from-violet-900/30 to-zinc-900 flex items-center justify-center">
                  <span className="text-4xl">📝</span>
                </div>
              )}
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs text-zinc-500 mb-3">
                  {post.date && <span>{post.date}</span>}
                  {post.author && <><span>·</span><span>{post.author}</span></>}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-violet-400 transition-colors line-clamp-2">{post.title}</h3>
                {post.excerpt && <p className="text-zinc-400 text-sm line-clamp-3">{post.excerpt}</p>}
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function TeamSection({ props }: { props: Record<string, unknown> }) {
  const members = Array.isArray(props.members) && (props.members as unknown[]).length > 0
    ? (props.members as Array<{ name: string; role?: string; bio?: string; avatar?: string; linkedin?: string; twitter?: string }>)
    : [
        { name: "Alex Rivera", role: "CEO & Co-founder", bio: "10+ years in AI research and product development.", avatar: "" },
        { name: "Jordan Lee", role: "CTO & Co-founder", bio: "Former research scientist at top AI labs.", avatar: "" },
        { name: "Sam Chen", role: "Head of Design", bio: "Crafting delightful experiences for millions of users.", avatar: "" },
      ];

  return (
    <section className="py-24 bg-black">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-white text-center mb-4">
          {str(props.title, "Meet the Team")}
        </h2>
        <p className="text-zinc-400 text-center mb-14">{str(props.subtitle, "")}</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {members.map((member, i) => (
            <div key={i} className="text-center bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-violet-500/30 transition-all duration-200">
              <div className="w-20 h-20 rounded-full mx-auto mb-4 overflow-hidden bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
                {member.avatar
                  ? <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                  : <span className="text-3xl font-bold text-white">{member.name.charAt(0)}</span>
                }
              </div>
              <div className="font-bold text-white text-lg mb-1">{member.name}</div>
              {member.role && <div className="text-violet-400 text-sm font-medium mb-3">{member.role}</div>}
              {member.bio && <p className="text-zinc-400 text-sm leading-relaxed">{member.bio}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ImageGridSection({ props }: { props: Record<string, unknown> }) {
  const images = Array.isArray(props.images) && (props.images as unknown[]).length > 0
    ? (props.images as Array<{ src: string; alt?: string; caption?: string }>)
    : [];

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6">
        {!!props.title && (
          <h2 className="text-4xl font-bold text-white text-center mb-4">{str(props.title)}</h2>
        )}
        {images.length === 0 ? (
          <div className="bg-zinc-900 border border-dashed border-zinc-700 rounded-2xl p-16 text-center">
            <div className="text-5xl mb-4">🖼️</div>
            <p className="text-zinc-500 text-sm">Add image URLs in the properties panel to populate this gallery.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {images.map((img, i) => (
              <div key={i} className="group relative rounded-xl overflow-hidden aspect-square bg-zinc-900 border border-zinc-800">
                <img src={img.src} alt={img.alt ?? ""} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                {img.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="text-white text-sm">{img.caption}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function FooterSection({ props }: { props: Record<string, unknown> }) {
  const links = Array.isArray(props.links)
    ? (props.links as Array<{ label: string; url: string }>)
    : [{ label: "Privacy", url: "#" }, { label: "Terms", url: "#" }, { label: "Contact", url: "#" }];

  return (
    <footer className="bg-zinc-950 border-t border-zinc-800 py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <div className="text-white font-bold text-lg mb-1">{str(props.brand, "Surge")}</div>
            {!!props.tagline && <p className="text-zinc-500 text-sm">{str(props.tagline)}</p>}
          </div>
          <nav className="flex flex-wrap gap-6 justify-center">
            {links.map((link, i) => (
              <a key={i} href={link.url} className="text-zinc-400 hover:text-white text-sm transition-colors">
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        {!!props.copyright && (
          <div className="mt-8 pt-6 border-t border-zinc-800 text-center text-zinc-600 text-xs">
            {str(props.copyright)}
          </div>
        )}
      </div>
    </footer>
  );
}

function GenericSection({ type, props }: { type: string; props: Record<string, unknown> }) {
  return (
    <section className="py-20 bg-zinc-950">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-12">
          <div className="text-4xl mb-4">📦</div>
          <h2 className="text-2xl font-bold text-white mb-2">
            {str(props.headline, type + " Section")}
          </h2>
          <p className="text-zinc-400">{str(props.subtext, "Configure this section's content in the properties panel.")}</p>
        </div>
      </div>
    </section>
  );
}

const SECTION_MAP: Record<string, React.ComponentType<{ props: Record<string, unknown> }>> = {
  Hero: HeroSection,
  Features: FeaturesSection,
  Pricing: PricingSection,
  Testimonials: TestimonialsSection,
  CTA: CTASection,
  FAQ: FAQSection,
  Newsletter: NewsletterSection,
  Stats: StatsSection,
  VideoEmbed: VideoEmbedSection,
  Banner: BannerSection,
  Separator: SeparatorSection,
  BlogPosts: BlogPostsSection,
  Team: TeamSection,
  ImageGrid: ImageGridSection,
  Footer: FooterSection,
};

export function PageRenderer({ components, className }: { components: PageComponent[]; className?: string }) {
  const sorted = [...components].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <div className={cn("bg-black text-white min-h-screen", className)}>
      {sorted.map((comp) => {
        const Section = SECTION_MAP[comp.componentType];
        if (Section) {
          return <Section key={comp.id ?? comp.sortOrder} props={comp.propsJson} />;
        }
        return <GenericSection key={comp.id ?? comp.sortOrder} type={comp.componentType} props={comp.propsJson} />;
      })}
    </div>
  );
}
