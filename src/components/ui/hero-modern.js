"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

const STYLE_ID = "hero3-animations";

const getRootTheme = () => {
  if (typeof document === "undefined") {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  const root = document.documentElement;
  if (root.classList.contains("dark")) return "dark";
  if (root.getAttribute("data-theme") === "dark" || root.dataset?.theme === "dark") return "dark";
  if (root.classList.contains("light")) return "light";
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
};

const useThemeSync = () => {
  const [theme, setTheme] = useState(() => getRootTheme());

  useEffect(() => {
    if (typeof document === "undefined") return;

    const sync = () => {
      const next = getRootTheme();
      setTheme((prev) => (prev === next ? prev : next));
    };

    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });

    const media =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const onMedia = () => sync();
    media?.addEventListener("change", onMedia);

    const onStorage = (event) => {
      if (event.key === "hero-theme" || event.key === "bento-theme") sync();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", onStorage);
    }

    return () => {
      observer.disconnect();
      media?.removeEventListener("change", onMedia);
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", onStorage);
      }
    };
  }, []);

  return [theme, setTheme];
};

const DeckGlyph = ({ theme = "dark" }) => {
  const stroke = theme === "dark" ? "#f5f5f5" : "#111111";
  const fill = theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(17,17,17,0.08)";

  return (
    <svg viewBox="0 0 120 120" className="h-16 w-16" aria-hidden>
      <circle
        cx="60"
        cy="60"
        r="46"
        fill="none"
        stroke={stroke}
        strokeWidth="1.4"
        className="motion-safe:animate-[hero3-orbit_8.5s_linear_infinite] motion-reduce:animate-none"
        style={{ strokeDasharray: "18 14" }}
      />
      <rect
        x="34"
        y="34"
        width="52"
        height="52"
        rx="14"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
        className="motion-safe:animate-[hero3-grid_5.4s_ease-in-out_infinite] motion-reduce:animate-none"
      />
      <circle cx="60" cy="60" r="7" fill={stroke} />
      <path
        d="M60 30v10M60 80v10M30 60h10M80 60h10"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        className="motion-safe:animate-[hero3-pulse_6s_ease-in-out_infinite] motion-reduce:animate-none"
      />
    </svg>
  );
};

function HeroOrbitDeck({ onSignup, onLogin }) {
  const [theme, setTheme] = useThemeSync();
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState("execution");
  const sectionRef = useRef(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.innerHTML = `
      @keyframes hero3-intro {
        0% { opacity: 0; transform: translate3d(0, 64px, 0) scale(0.98); filter: blur(12px); }
        60% { filter: blur(0); }
        100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0); }
      }
      @keyframes hero3-card {
        0% { opacity: 0; transform: translate3d(0, 32px, 0) scale(0.95); }
        100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
      }
      @keyframes hero3-orbit {
        0% { stroke-dashoffset: 0; transform: rotate(0deg); }
        100% { stroke-dashoffset: -64; transform: rotate(360deg); }
      }
      @keyframes hero3-grid {
        0%, 100% { transform: rotate(-2deg); opacity: 0.7; }
        50% { transform: rotate(2deg); opacity: 1; }
      }
      @keyframes hero3-pulse {
        0%, 100% { stroke-dasharray: 0 200; opacity: 0.2; }
        45%, 60% { stroke-dasharray: 200 0; opacity: 1; }
      }
      @keyframes hero3-glow {
        0%, 100% { opacity: 0.45; transform: translate3d(0,0,0); }
        50% { opacity: 0.9; transform: translate3d(0,-8px,0); }
      }
      @keyframes hero3-drift {
        0%, 100% { transform: translate3d(0,0,0) rotate(-3deg); }
        50% { transform: translate3d(0,-12px,0) rotate(3deg); }
      }
    `;
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, []);

  useEffect(() => {
    if (!sectionRef.current || typeof window === "undefined") {
      setVisible(true);
      return;
    }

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

  const toggleTheme = () => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const current = getRootTheme();
    const next = current === "dark" ? "light" : "dark";

    root.classList.toggle("dark", next === "dark");
    root.classList.toggle("light", next === "light");
    root.setAttribute("data-theme", next);

    if (typeof window !== "undefined") {
      try {
        window.localStorage?.setItem("hero-theme", next);
      } catch (_err) {
        /* ignore */
      }
    }
    setTheme(next);
  };

  const palette = useMemo(
    () =>
      theme === "dark"
        ? {
          surface: "bg-black text-white",
          subtle: "text-white/60",
          border: "border-white/12",
          card: "bg-white/6",
          accent: "bg-white/12",
          glow: "rgba(255,255,255,0.14)",
          background: {
            color: "#040404",
            layers: [
              "radial-gradient(ellipse 80% 60% at 10% -10%, rgba(255,255,255,0.15), transparent 60%)",
              "radial-gradient(ellipse 90% 70% at 90% -20%, rgba(120,120,120,0.12), transparent 70%)",
            ],
            dots: "radial-gradient(circle at 25% 25%, rgba(250,250,250,0.08) 0.7px, transparent 1px), radial-gradient(circle at 75% 75%, rgba(250,250,250,0.08) 0.7px, transparent 1px)",
          },
        }
        : {
          surface: "bg-white text-neutral-950",
          subtle: "text-neutral-600",
          border: "border-neutral-200/80",
          card: "bg-neutral-100/80",
          accent: "bg-neutral-100",
          glow: "rgba(17,17,17,0.08)",
          background: {
            color: "#f5f5f4",
            layers: [
              "radial-gradient(ellipse 80% 60% at 10% -10%, rgba(15,15,15,0.12), transparent 60%)",
              "radial-gradient(ellipse 90% 70% at 90% -20%, rgba(15,15,15,0.08), transparent 70%)",
            ],
            dots: "radial-gradient(circle at 25% 25%, rgba(17,17,17,0.12) 0.7px, transparent 1px), radial-gradient(circle at 75% 75%, rgba(17,17,17,0.08) 0.7px, transparent 1px)",
          },
        },
    [theme]
  );

  const metrics = [
    { label: "Success", value: "95%" },
    { label: "Students", value: "10K+" },
    { label: "Rating", value: "98%" },
  ];

  const modes = useMemo(
    () => ({
      strategy: {
        title: "AI Personalization",
        description:
          "Advanced AI-powered personalized learning features are coming soon to revolutionize your study experience.",
        items: [
          "Coming Soon - Adaptive learning paths",
          "Coming Soon - Real-time difficulty adjustment", 
          "Coming Soon - Personalized weak area targeting",
        ],
      },
      execution: {
        title: "Exam Mastery",
        description:
          "Comprehensive exam preparation with instant feedback, detailed analytics, and smart study planning to ensure you're always ready for success.",
        items: [
          "Instant performance analytics",
          "Smart study planning and progress tracking",
          "Mock tests with real exam patterns",
        ],
      },
    }),
    []
  );

  const activeMode = modes[mode];

  const protocols = [
    {
      name: "JEE Preparation",
      detail: "Comprehensive JEE Main & Advanced preparation with personalized study plans and mock tests.",
      status: "Active",
    },
    {
      name: "NEET Mastery",
      detail: "Complete NEET preparation with medical entrance focus and targeted practice sessions.",
      status: "Active",
    },
    {
      name: "Board Excellence",
      detail: "CBSE and state board exam preparation with chapter-wise tests and performance tracking.",
      status: "Active",
    },
  ];

  const setSpotlight = (event) => {
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    target.style.setProperty("--hero3-x", `${event.clientX - rect.left}px`);
    target.style.setProperty("--hero3-y", `${event.clientY - rect.top}px`);
  };

  const clearSpotlight = (event) => {
    const target = event.currentTarget;
    target.style.removeProperty("--hero3-x");
    target.style.removeProperty("--hero3-y");
  };

  const showcaseImage = {
    src: "/bg.png",
    alt: "Bodh AI - Empowering student success through personalized learning",
  };

  return (
    <div className={`relative isolate min-h-screen w-full transition-colors duration-700 ${palette.surface}`}>
      <div
        className="pointer-events-none absolute inset-0 -z-30"
        style={{
          backgroundColor: palette.background.color,
          backgroundImage: palette.background.layers.join(", "),
          backgroundRepeat: "no-repeat",
          backgroundSize: "cover",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 -z-20 opacity-80"
        style={{
          backgroundImage: palette.background.dots,
          backgroundSize: "12px 12px",
          backgroundRepeat: "repeat",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(60% 50% at 50% 10%, rgba(255,255,255,0.18), transparent 70%)"
              : "radial-gradient(60% 50% at 50% 10%, rgba(17,17,17,0.12), transparent 70%)",
          filter: "blur(22px)",
        }}
      />

      <section
        ref={sectionRef}
        className={`relative flex min-h-screen w-full flex-col gap-16 px-6 py-24 transition-opacity duration-700 md:gap-20 md:px-10 lg:px-16 xl:px-24 ${visible ? "motion-safe:animate-[hero3-intro_1s_cubic-bezier(.22,.68,0,1)_forwards]" : "opacity-0"
          }`}
      >
        <header className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)] lg:items-end">
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/5 px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.4em] text-green-700 dark:text-green-300`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                  Platform Ready
                </span>
                <span
                  className={`inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/5 px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.4em] text-green-700 dark:text-green-300`}
                >
                  AI Powered
                </span>
              </div>
              
              <button
                type="button"
                onClick={toggleTheme}
                className={`relative inline-flex h-10 w-20 items-center rounded-full border transition-all duration-500 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-green-500/50 ${
                  theme === "dark" 
                    ? "bg-slate-800 border-slate-700" 
                    : "bg-orange-100 border-orange-200"
                }`}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {/* Sun Icon */}
                <div className={`absolute left-2 transition-all duration-500 ${theme === "dark" ? "opacity-30 scale-75" : "opacity-100 scale-100"}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-orange-500">
                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" fill="currentColor"/>
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 6.34L4.93 4.93M19.07 19.07l-1.41-1.41" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
                
                {/* Moon Icon */}
                <div className={`absolute right-2 transition-all duration-500 ${theme === "dark" ? "opacity-100 scale-100" : "opacity-30 scale-75"}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-slate-300">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" strokeWidth="2" fill="currentColor"/>
                  </svg>
                </div>
                
                {/* Toggle Circle */}
                <span
                  className={`inline-block h-8 w-8 transform rounded-full shadow-lg transition-all duration-500 ${
                    theme === "dark" 
                      ? "translate-x-10 bg-slate-600" 
                      : "translate-x-0 bg-white"
                  }`}
                />
                <span className="sr-only">Toggle theme</span>
              </button>
            </div>

            <div className="space-y-6">
              <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
                Transform your study sessions into exam success with AI-powered precision.
              </h1>
              <p className={`max-w-2xl text-base md:text-lg ${palette.subtle}`}>
                Experience personalized learning that adapts to your pace. Our AI analyzes your performance and creates custom study plans for JEE, NEET, and Board exams.
              </p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <div className={`flex divide-x divide-green-500/20 overflow-hidden rounded-full border border-green-500/30 bg-green-500/5 text-sm uppercase tracking-[0.25em] w-fit`}>
                {metrics.map((metric) => (
                  <div key={metric.label} className="flex flex-col px-6 py-4 text-center min-w-[100px]">
                    <span className={`text-xs whitespace-nowrap ${palette.subtle}`}>{metric.label}</span>
                    <span className="text-xl font-semibold tracking-tight leading-tight text-green-700 dark:text-green-300">{metric.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <button
                onClick={onSignup}
                className="inline-flex items-center justify-center px-8 py-4 text-base font-semibold text-white transition-all duration-200 bg-gradient-to-r from-green-600 to-lime-400 border border-transparent rounded-md hover:from-green-700 hover:to-lime-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-600"
              >
                Get Started Free
              </button>
              <button
                onClick={onLogin}
                className={`inline-flex items-center justify-center px-8 py-4 text-base font-semibold transition-all duration-200 border rounded-md ${palette.border} hover:bg-green-500/10 hover:border-green-500/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500`}
              >
                Login to Account
              </button>
            </div>
          </div>

          <div className={`relative flex flex-col gap-6 rounded-3xl border p-8 transition ${palette.border} ${palette.card}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-[0.35em]">Mode</p>
                <h2 className="text-xl font-semibold tracking-tight">{activeMode.title}</h2>
              </div>
              <DeckGlyph theme={theme} />
            </div>

            <p className={`text-sm leading-relaxed ${palette.subtle}`}>{activeMode.description}</p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode("execution")}
                className={`flex-1 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.35em] transition ${mode === "execution"
                  ? "bg-green-500 text-white border-green-500 dark:bg-green-600 dark:border-green-600"
                  : `border-green-500/30 hover:border-green-500/50 hover:bg-green-500/5 ${palette.accent}`
                  }`}
              >
                Exam Prep
              </button>
              <button
                type="button"
                onClick={() => setMode("strategy")}
                className={`flex-1 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.35em] transition ${mode === "strategy"
                  ? "bg-green-500 text-white border-green-500 dark:bg-green-600 dark:border-green-600"
                  : `border-green-500/30 hover:border-green-500/50 hover:bg-green-500/5 ${palette.accent}`
                  }`}
              >
                <span className="block">AI Learning</span>
                <span className="block text-[9px] opacity-75 normal-case tracking-normal">(Coming Soon)</span>
              </button>
            </div>

            <ul className="space-y-2 text-sm">
              {activeMode.items.map((item) => (
                <li key={item} className={`flex items-start gap-3 ${palette.subtle}`}>
                  <span className="mt-1 h-2 w-2 rounded-full bg-green-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <div className="grid gap-10 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,0.9fr)] xl:items-stretch">
          <div className={`order-2 flex flex-col gap-6 rounded-3xl border p-8 transition ${palette.border} ${palette.card} xl:order-1`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.35em]">Platform Features</h3>
              <span className="text-xs uppercase tracking-[0.35em] opacity-60">v2.0</span>
            </div>

            <p className={`text-sm leading-relaxed ${palette.subtle}`}>
              Designed for students who demand excellence. Our AI-powered platform provides personalized learning experiences that adapt to your unique study patterns and exam goals.
            </p>

            <div className="grid gap-3">
              {["AI-powered mock tests", "Real-time performance analytics", "Smart study planning"].map((item) => (
                <div
                  key={item}
                  className="group relative overflow-hidden rounded-2xl border px-4 py-3 text-xs uppercase tracking-[0.3em] transition duration-500 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(34,197,94,0.25)] hover:border-green-500/30"
                >
                  <span>{item}</span>
                  <span
                    className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100"
                    style={{
                      background: `radial-gradient(180px circle at 50% 20%, rgba(34, 197, 94, 0.15), transparent 70%)`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <figure className="order-1 overflow-hidden rounded-[32px] border transition xl:order-2" style={{ position: "relative" }}>
            <div className="relative w-full pb-[140%] sm:pb-[110%] lg:pb-[85%]">
              <img
                src={showcaseImage.src}
                alt={showcaseImage.alt}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/50 mix-blend-soft-light dark:from-white/10" />
              <div className="pointer-events-none absolute inset-0 border border-white/10 mix-blend-overlay dark:border-white/20" />
              <span className="pointer-events-none absolute -left-16 top-16 h-40 w-40 rounded-full border border-white/15 opacity-70 motion-safe:animate-[hero3-glow_9s_ease-in-out_infinite]" />
              <span className="pointer-events-none absolute -right-12 bottom-16 h-48 w-48 rounded-full border border-white/10 opacity-40 motion-safe:animate-[hero3-drift_12s_ease-in-out_infinite]" />
            </div>
            <figcaption className={`flex items-center justify-between px-6 py-5 text-xs uppercase tracking-[0.35em] ${palette.subtle}`}>
              <span>Student Success</span>
              <span className="flex items-center gap-2">
                <span className="h-1 w-8 bg-current" />
                AI Powered
              </span>
            </figcaption>
          </figure>

          <aside className={`order-3 flex flex-col gap-6 rounded-3xl border p-8 transition ${palette.border} ${palette.card} xl:order-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.35em]">Exam Programs</h3>
              <span className="text-xs uppercase tracking-[0.35em] opacity-60">Available</span>
            </div>

            <ul className="space-y-4">
              {protocols.map((protocol, index) => (
                <li
                  key={protocol.name}
                  onMouseMove={setSpotlight}
                  onMouseLeave={clearSpotlight}
                  className="group relative overflow-hidden rounded-2xl border px-5 py-4 transition duration-500 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(34,197,94,0.25)] hover:border-green-500/30"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div
                    className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100"
                    style={{
                      background:
                        theme === "dark"
                          ? "radial-gradient(190px circle at var(--hero3-x, 50%) var(--hero3-y, 50%), rgba(34, 197, 94, 0.15), transparent 72%)"
                          : "radial-gradient(190px circle at var(--hero3-x, 50%) var(--hero3-y, 50%), rgba(34, 197, 94, 0.12), transparent 72%)",
                    }}
                  />
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold uppercase tracking-[0.25em]">{protocol.name}</h4>
                    <span className="text-[10px] uppercase tracking-[0.35em] opacity-70">{protocol.status}</span>
                  </div>
                  <p className={`mt-3 text-sm leading-relaxed ${palette.subtle}`}>{protocol.detail}</p>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default HeroOrbitDeck;
export { HeroOrbitDeck };
