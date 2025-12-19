"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

const STYLE_ID = "bento3-animations";

const flows = [
  {
    id: "01",
    variant: "orbit",
    meta: "Discovery",
    title: "Personalised Test Based on Performance and PYQs",
    description: "Our advanced AI analyzes your learning patterns and performance data to identify knowledge gaps and create personalized study roadmaps tailored to your unique needs.",
    statLabel: "Analysis time",
    statValue: "< 2 min",
  },
  {
    id: "02",
    variant: "relay",
    meta: "Personalization",
    title: "Fine-Tuned Learning Experience",
    description: "Dynamic study plans that evolve with your progress. Each test result refines your learning journey, ensuring you focus on areas that need the most attention.",
    statLabel: "Success rate",
    statValue: "95%",
  },
  {
    id: "03",
    variant: "wave",
    meta: "Practice",
    title: "Take Your Test Whenever, Wherever for Free",
    description: "Access thousands of practice questions for JEE, NEET, and Board exams. Each test is customized based on your performance history and target exam patterns.",
    statLabel: "Questions available",
    statValue: "50K+",
  },
  {
    id: "04",
    variant: "spark",
    meta: "Analytics",
    title: "Real-time Performance Tracking",
    description: "Comprehensive analytics dashboard showing your progress, weak areas, time management, and predicted scores with detailed insights for improvement.",
    statLabel: "Metrics tracked",
    statValue: "25+",
  },

];

const metrics = [
  { label: "Average improvement", value: "40+ pts" },
  { label: "Student satisfaction", value: "98.5%" },
  { label: "Success stories", value: "10K+" },
];

const palettes = {
  dark: {
    surface: "bg-neutral-950 text-neutral-100",
    heading: "text-white",
    muted: "text-neutral-400",
    capsule: "bg-white/5 border-white/10 text-white/80",
    card: "bg-neutral-900/55",
    cardBorder: "border-white/10",
    metric: "bg-white/5 border-white/10 text-white/70",
    headingAccent: "bg-white/10",
    toggleSurface: "bg-white/10",
    toggle: "border-white/15 text-white",
    button: "border-white/15 text-white hover:border-white/40 hover:bg-white/10",
    gridColor: "rgba(255, 255, 255, 0.06)",
    overlay: "linear-gradient(180deg, rgba(10,10,10,0.92) 0%, rgba(10,10,10,0.7) 45%, rgba(10,10,10,0.92) 100%)",
    focusGlow: "rgba(255, 255, 255, 0.14)",
    iconStroke: "rgba(34, 197, 94, 0.8)", // Green tint
    iconTrail: "rgba(34, 197, 94, 0.4)", // Green tint
  },
  light: {
    surface: "bg-slate-100 text-neutral-900",
    heading: "text-neutral-900",
    muted: "text-neutral-600",
    capsule: "bg-white/70 border-neutral-200 text-neutral-700",
    card: "bg-white/80",
    cardBorder: "border-neutral-200",
    metric: "bg-white border-neutral-200 text-neutral-600",
    headingAccent: "bg-neutral-900/10",
    toggleSurface: "bg-white",
    toggle: "border-neutral-300 text-neutral-900",
    button: "border-neutral-300 text-neutral-900 hover:border-neutral-500 hover:bg-neutral-900/5",
    gridColor: "rgba(17, 17, 17, 0.08)",
    overlay: "linear-gradient(180deg, rgba(248,250,252,0.96) 0%, rgba(241,245,249,0.68) 45%, rgba(248,250,252,0.96) 100%)",
    focusGlow: "rgba(15, 23, 42, 0.15)",
    iconStroke: "rgba(34, 197, 94, 0.9)", // Green tint
    iconTrail: "rgba(34, 197, 94, 0.5)", // Green tint
  },
};

const getRootTheme = () => {
  if (typeof document === "undefined") {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  const root = document.documentElement;
  if (root.classList.contains("dark")) return "dark";
  if (root.dataset?.theme === "dark" || root.getAttribute("data-theme") === "dark") return "dark";
  if (root.classList.contains("light")) return "light";
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
};

function BentoSection() {
  const [theme, setTheme] = useState(() => getRootTheme());
  const [introReady, setIntroReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.innerHTML = `
      @keyframes bento3-card-in {
        0% { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.97); filter: blur(12px); }
        60% { filter: blur(0); }
        100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0); }
      }
      @keyframes bento3-flare {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      @keyframes bento3-dash {
        0% { transform: translateX(-25%); opacity: 0; }
        30% { opacity: 1; }
        70% { opacity: 1; }
        100% { transform: translateX(25%); opacity: 0; }
      }
      @keyframes bento3-wave {
        0% { transform: translateX(-45%); }
        100% { transform: translateX(45%); }
      }
      @keyframes bento3-pulse {
        0% { transform: scale(0.8); opacity: 0.6; }
        70% { opacity: 0.05; }
        100% { transform: scale(1.35); opacity: 0; }
      }
      .bento3-card {
        opacity: 0;
        transform: translate3d(0, 32px, 0);
        filter: blur(14px);
        transition: border-color 400ms ease, background 400ms ease, padding 300ms ease;
      }
      .bento3-card[data-visible="true"] {
        animation: bento3-card-in 760ms cubic-bezier(0.22, 0.68, 0, 1) forwards;
        animation-delay: var(--bento3-delay, 0ms);
      }
      .bento3-icon {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 3.25rem;
        width: 3.25rem;
        border-radius: 9999px;
        overflow: hidden;
        isolation: isolate;
      }
      .bento3-icon::before,
      .bento3-icon::after {
        content: "";
        position: absolute;
        inset: 4px;
        border-radius: inherit;
        border: 1px solid var(--bento3-icon-trail);
        opacity: 0.45;
      }
      .bento3-icon::after {
        inset: 10px;
        opacity: 0.2;
      }
      .bento3-icon[data-variant="orbit"] span {
        position: absolute;
        height: 140%;
        width: 3px;
        background: linear-gradient(180deg, transparent, var(--bento3-icon-stroke) 55%, transparent);
        transform-origin: center;
        animation: bento3-flare 8s linear infinite;
      }
      .bento3-icon[data-variant="relay"] span {
        position: absolute;
        inset: 18px;
        border-top: 1px solid var(--bento3-icon-stroke);
        border-bottom: 1px solid var(--bento3-icon-stroke);
        transform: skewX(-15deg);
      }
      .bento3-icon[data-variant="relay"] span::before,
      .bento3-icon[data-variant="relay"] span::after {
        content: "";
        position: absolute;
        height: 1px;
        width: 120%;
        left: -10%;
        background: linear-gradient(90deg, transparent, var(--bento3-icon-stroke), transparent);
        animation: bento3-dash 2.6s ease-in-out infinite;
      }
      .bento3-icon[data-variant="relay"] span::after {
        top: 70%;
        animation-delay: 0.9s;
      }
      .bento3-icon[data-variant="wave"] span {
        position: absolute;
        inset: 12px;
        border-radius: 999px;
        overflow: hidden;
      }
      .bento3-icon[data-variant="wave"] span::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 5%, var(--bento3-icon-stroke) 50%, transparent 95%);
        transform: translateX(-45%);
        animation: bento3-wave 2.8s ease-in-out infinite alternate;
      }
      .bento3-icon[data-variant="spark"] span {
        position: absolute;
        inset: 0;
      }
      .bento3-icon[data-variant="spark"] span::before,
      .bento3-icon[data-variant="spark"] span::after {
        content: "";
        position: absolute;
        inset: 12px;
        border-radius: 9999px;
        border: 1px solid var(--bento3-icon-stroke);
        opacity: 0.28;
        animation: bento3-pulse 2.8s ease-out infinite;
      }
      .bento3-icon[data-variant="spark"] span::after {
        animation-delay: 0.9s;
      }
      .bento3-icon[data-variant="loop"] span {
        position: absolute;
        inset: 12px;
      }
      .bento3-icon[data-variant="loop"] span::before,
      .bento3-icon[data-variant="loop"] span::after {
        content: "";
        position: absolute;
        height: 1px;
        width: 100%;
        top: 50%;
        left: 0;
        background: linear-gradient(90deg, transparent, var(--bento3-icon-stroke), transparent);
      }
      .bento3-icon[data-variant="loop"] span::before {
        transform: rotate(90deg);
      }
      .bento3-icon[data-variant="loop"] span::after {
        opacity: 0.4;
        transform: rotate(0deg);
      }
    `;
    document.head.appendChild(style);

    return () => {
      if (style.parentNode) style.remove();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      setIntroReady(true);
      setVisible(true);
      return;
    }
    const frame = window.requestAnimationFrame(() => setIntroReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const syncTheme = () => {
      const next = getRootTheme();
      setTheme((prev) => (prev === next ? prev : next));
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });

    const handleStorage = (event) => {
      if (event.key === "bento-theme") syncTheme();
    };

    const media =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const handleMedia = () => syncTheme();

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorage);
    }
    media?.addEventListener("change", handleMedia);

    return () => {
      observer.disconnect();
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorage);
      }
      media?.removeEventListener("change", handleMedia);
    };
  }, []);

  useEffect(() => {
    if (!sectionRef.current || typeof window === "undefined") return;
    const node = sectionRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const palette = useMemo(() => palettes[theme], [theme]);
  const containerStyle = useMemo(
    () => ({
      "--bento3-grid-color": palette.gridColor,
      "--bento3-focus-glow": palette.focusGlow,
      "--bento3-icon-stroke": palette.iconStroke,
      "--bento3-icon-trail": palette.iconTrail,
    }),
    [palette.gridColor, palette.focusGlow, palette.iconStroke, palette.iconTrail]
  );

  const toggleTheme = () => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    root.classList.toggle("dark", next === "dark");
    try {
      window.localStorage?.setItem("bento-theme", next);
    } catch (_err) {
      /* ignore */
    }
    setTheme(next);
  };

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden transition-colors duration-700 ${palette.surface}`}
      style={containerStyle}
    >
      <div
        className="absolute inset-0 -z-20"
        style={{
          backgroundImage: `linear-gradient(to right, var(--bento3-grid-color) 1px, transparent 1px),
                           linear-gradient(to bottom, var(--bento3-grid-color) 1px, transparent 1px)`,
          backgroundSize: "22px 22px",
          backgroundPosition: "0 0, 0 0",
          maskImage: `repeating-linear-gradient(to right, black 0px, black 3px, transparent 3px, transparent 8px),
                     repeating-linear-gradient(to bottom, black 0px, black 3px, transparent 3px, transparent 8px)`,
          WebkitMaskImage: `repeating-linear-gradient(to right, black 0px, black 3px, transparent 3px, transparent 8px),
                           repeating-linear-gradient(to bottom, black 0px, black 3px, transparent 3px, transparent 8px)`,
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      />
      <div className="absolute inset-0 -z-10 pointer-events-none" style={{ background: palette.overlay }} />

      <section
        ref={sectionRef}
        className={`relative z-10 mx-auto flex max-w-6xl flex-col gap-12 py-24 px-6 md:gap-16 ${introReady && visible ? "" : "opacity-0"
          }`}
      >
        <div
          className={`mx-auto flex w-full max-w-xl items-center justify-between gap-4 rounded-full border px-5 py-3 text-[11px] uppercase tracking-[0.5em] transition-all duration-700 ${introReady ? "opacity-100 translate-y-0" : "translate-y-5 opacity-0"
            } ${palette.capsule}`}
        >
          <span className="relative flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_0_6px_rgba(34,197,94,0.15)]" />
            AI-Powered Platform
          </span>
          <span className="font-medium">Bodh AI Features</span>
        </div>

        <header className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-3 rounded-full px-3 py-1 text-xs uppercase tracking-[0.4em] text-current">
              <span className={`h-1 w-14 rounded-full ${palette.headingAccent}`} />
              Exam preparation system
            </div>
            <h1 className={`text-3xl font-semibold leading-tight sm:text-4xl md:text-5xl ${palette.heading}`}>
              Complete learning workflow that adapts to your exam preparation rhythm.
            </h1>
            <p className={`max-w-2xl text-sm sm:text-base md:text-lg ${palette.muted}`}>
              From AI analysis to 24/7 support - every component works together to maximize your exam success with personalized learning paths.
            </p>
          </div>


        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 xl:gap-8">
          {flows.map((flow, index) => (
            <FlowCard key={flow.id} flow={flow} palette={palette} index={index} visible={visible} />
          ))}
        </div>

        <div
          className={`grid grid-cols-1 gap-4 rounded-[28px] border border-green-500/30 p-6 sm:grid-cols-2 md:grid-cols-3 ${palette.card}`}
        >
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className={`rounded-[22px] border border-green-500/30 bg-green-500/5 px-5 py-6 text-xs uppercase tracking-[0.22em] text-center sm:text-sm sm:tracking-[0.25em] text-green-600 dark:text-green-400`}
            >
              <span className="block text-[10px] opacity-60 sm:text-[11px]">{metric.label}</span>
              <span className="mt-2 block text-base font-semibold tracking-[0.08em] sm:text-lg sm:tracking-[0.12em]">
                {metric.value}
              </span>
            </div>
          ))}
        </div>

        <footer className="flex flex-col gap-5 border-t border-dashed border-current/20 pt-8 text-sm md:flex-row md:items-center md:justify-between">
          <div className={`flex flex-col gap-2 ${palette.muted}`}>
            <span className="text-xs uppercase tracking-[0.35em]">Ready for your success</span>
            <span className="text-base font-medium text-current">
              Start your personalized exam preparation journey with Bodh AI today.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className={`rounded-full border border-green-500/30 hover:border-green-500/50 hover:bg-green-500/10 px-5 py-2.5 text-sm font-medium transition ${palette.button}`}
            >
              Get started free
            </button>
            <a href="#" className="text-xs uppercase tracking-[0.35em] underline-offset-4 transition hover:underline">
              View demo
            </a>
          </div>
        </footer>
      </section>
    </div>
  );
}

function FlowCard({ flow, palette, index, visible }) {
  const cardRef = useRef(null);

  const setGlow = (event) => {
    const target = cardRef.current;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty("--bento3-x", `${event.clientX - rect.left}px`);
    target.style.setProperty("--bento3-y", `${event.clientY - rect.top}px`);
  };

  const clearGlow = () => {
    const target = cardRef.current;
    if (!target) return;
    target.style.removeProperty("--bento3-x");
    target.style.removeProperty("--bento3-y");
  };

  return (
    <article
      ref={cardRef}
      className={`bento3-card group relative overflow-hidden rounded-[28px] border ${palette.cardBorder} ${palette.card} p-5 sm:p-6 transition-all duration-500 hover:border-green-500/30 hover:shadow-[0_14px_40px_rgba(34,197,94,0.25)] flex flex-col min-h-[350px] sm:min-h-[400px]`}
      data-visible={visible}
      style={{ "--bento3-delay": `${index * 90}ms` }}
      onMouseMove={setGlow}
      onMouseLeave={clearGlow}
    >
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start flex-1">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center text-xs uppercase tracking-[0.3em] opacity-50 sm:h-12 sm:w-12">
          {flow.id}
        </div>
        <div className="flex flex-col gap-4 lg:flex-1">
          <span
            className={`inline-flex w-fit items-center rounded-full border border-green-500/30 bg-green-500/5 px-3 py-1 text-[10px] uppercase tracking-[0.4em] text-green-600 dark:text-green-400`}
          >
            {flow.meta}
          </span>
          <h3 className={`text-xl font-semibold leading-tight sm:text-2xl ${palette.heading}`}>{flow.title}</h3>
          <p className={`text-sm leading-relaxed sm:text-base ${palette.muted}`}>{flow.description}</p>
        </div>
        <div
          className={`mt-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${palette.cardBorder} ${palette.card} sm:h-14 sm:w-14 lg:ml-auto lg:mt-0 lg:h-16 lg:w-16`}
        >
          <AnimatedIcon variant={flow.variant} />
        </div>
      </div>
      <div className="flex items-center justify-between pt-4 border-t border-green-500/20 mt-auto">
        <div className="flex items-center gap-1">
          <span className="h-1 w-4 bg-green-500 rounded-full"></span>
          <span className="text-[0.65rem] uppercase tracking-[0.25em] text-green-600 dark:text-green-400 sm:text-xs sm:tracking-[0.35em] leading-none">{flow.statLabel}</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[0.65rem] uppercase tracking-[0.25em] font-semibold text-green-600 dark:text-green-400 sm:text-xs sm:tracking-[0.35em] leading-none">{flow.statValue}</span>
          <span className="h-1 w-4 bg-green-500 rounded-full"></span>
        </div>
      </div>
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(200px circle at var(--bento3-x, 50%) var(--bento3-y, 50%), rgba(34, 197, 94, 0.15), transparent 68%)`,
        }}
      />
    </article>
  );
}

function AnimatedIcon({ variant }) {
  return (
    <span className="bento3-icon" data-variant={variant}>
      <span />
    </span>
  );
}

export default BentoSection;
export { BentoSection };
