import React, { useEffect, useMemo, useRef, useState } from "react";

function TestimonialsSection() {
  const spiralRef = useRef(null);
  const [cfg, setCfg] = useState({
    points: 800,
    dotRadius: 1.6,
    duration: 3,
    gradient: "none",
    color: "#ffffff",
    pulseEffect: true,
    opacityMin: 0.25,
    opacityMax: 0.9,
    sizeMin: 0.5,
    sizeMax: 1.35,
    background: "transparent",
  });

  const gradients = useMemo(() => ({
    none: [],
    grayscale: ["#ffffff", "#999999", "#333333"],
  }), []);

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === "r") randomize();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!spiralRef.current) return;

    const SIZE = 620;
    const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
    const N = cfg.points;
    const DOT = cfg.dotRadius;
    const CENTER = SIZE / 2;
    const PADDING = 4;
    const MAX_R = CENTER - PADDING - DOT;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", String(SIZE));
    svg.setAttribute("height", String(SIZE));
    svg.setAttribute("viewBox", `0 0 ${SIZE} ${SIZE}`);

    if (cfg.gradient !== "none") {
      const defs = document.createElementNS(svgNS, "defs");
      const g = document.createElementNS(svgNS, "linearGradient");
      g.setAttribute("id", "spiralGradient");
      g.setAttribute("gradientUnits", "userSpaceOnUse");
      g.setAttribute("x1", "0%");
      g.setAttribute("y1", "0%");
      g.setAttribute("x2", "100%");
      g.setAttribute("y2", "100%");

      gradients[cfg.gradient].forEach((color, idx, arr) => {
        const stop = document.createElementNS(svgNS, "stop");
        stop.setAttribute("offset", `${(idx * 100) / (arr.length - 1)}%`);
        stop.setAttribute("stop-color", color);
        g.appendChild(stop);
      });

      defs.appendChild(g);
      svg.appendChild(defs);
    }

    for (let i = 0; i < N; i++) {
      const idx = i + 0.5;
      const frac = idx / N;
      const r = Math.sqrt(frac) * MAX_R;
      const theta = idx * GOLDEN_ANGLE;
      const x = CENTER + r * Math.cos(theta);
      const y = CENTER + r * Math.sin(theta);

      const c = document.createElementNS(svgNS, "circle");
      c.setAttribute("cx", x.toFixed(3));
      c.setAttribute("cy", y.toFixed(3));
      c.setAttribute("r", String(DOT));
      c.setAttribute("fill", cfg.gradient === "none" ? cfg.color : "url(#spiralGradient)");
      c.setAttribute("opacity", "0.6");

      if (cfg.pulseEffect) {
        const animR = document.createElementNS(svgNS, "animate");
        animR.setAttribute("attributeName", "r");
        animR.setAttribute("values", `${DOT * cfg.sizeMin};${DOT * cfg.sizeMax};${DOT * cfg.sizeMin}`);
        animR.setAttribute("dur", `${cfg.duration}s`);
        animR.setAttribute("begin", `${(frac * cfg.duration).toFixed(3)}s`);
        animR.setAttribute("repeatCount", "indefinite");
        c.appendChild(animR);

        const animO = document.createElementNS(svgNS, "animate");
        animO.setAttribute("attributeName", "opacity");
        animO.setAttribute("values", `${cfg.opacityMin};${cfg.opacityMax};${cfg.opacityMin}`);
        animO.setAttribute("dur", `${cfg.duration}s`);
        animO.setAttribute("begin", `${(frac * cfg.duration).toFixed(3)}s`);
        animO.setAttribute("repeatCount", "indefinite");
        c.appendChild(animO);
      }

      svg.appendChild(c);
    }

    spiralRef.current.innerHTML = "";
    spiralRef.current.appendChild(svg);
  }, [cfg, gradients]);

  function randomize() {
    const rand = (min, max) => Math.random() * (max - min) + min;
    const useBW = Math.random() > 0.4;
    setCfg((c) => ({
      ...c,
      points: Math.floor(rand(400, 1800)),
      dotRadius: rand(0.8, 3),
      duration: rand(1.2, 6),
      pulseEffect: Math.random() > 0.3,
      opacityMin: rand(0.1, 0.4),
      opacityMax: rand(0.6, 1),
      sizeMin: rand(0.4, 0.9),
      sizeMax: rand(1.1, 2.1),
      gradient: useBW ? "none" : "grayscale",
      color: "#ffffff",
    }));
  }

  const testimonials = [
    {
      name: "Rahul Kumar",
      exam: "JEE Main 2024",
      score: "98.5 Percentile",
      quote: "Bodh AI's personalized approach helped me identify my weak areas in Physics. The AI-generated tests were spot-on with the actual JEE pattern.",
      meta: "Physics"
    },
    {
      name: "Priya Sharma", 
      exam: "NEET 2024",
      score: "680/720 Score",
      quote: "The 24/7 doubt resolution feature was a game-changer. I could get instant help even during late-night study sessions.",
      meta: "Biology"
    },
    {
      name: "Ankit Patel",
      exam: "CBSE Class 12", 
      score: "95% Score",
      quote: "The analytics dashboard showed exactly where I was losing marks. Focused preparation helped me achieve 95% in boards.",
      meta: "Mathematics"
    },
    {
      name: "Sneha Reddy",
      exam: "JEE Advanced 2024",
      score: "AIR 247",
      quote: "Mock tests felt like real exams. The difficulty progression and adaptive learning made all the difference in my preparation.",
      meta: "Chemistry"
    },
    {
      name: "Arjun Singh",
      exam: "NEET 2024",
      score: "695/720 Score", 
      quote: "Personalized study plans saved me months of unfocused preparation. Every minute was optimized for maximum impact.",
      meta: "Zoology"
    }
  ];

  const spans = [
    "md:col-span-4 md:row-span-2",
    "md:col-span-2 md:row-span-1", 
    "md:col-span-2 md:row-span-1",
    "md:col-span-3 md:row-span-1",
    "md:col-span-3 md:row-span-1",
  ];

  return (
    <div className="min-h-screen w-full relative bg-slate-50 dark:bg-neutral-950">
      {/* Theme-aware background */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: "radial-gradient(125% 125% at 50% 10%, #f8fafc 40%, #e2e8f0 100%)",
        }}
      />
      <div
        className="absolute inset-0 z-0 dark:block hidden"
        style={{
          background: "radial-gradient(125% 125% at 50% 10%, #000000 40%, #0B4B20 100%)",
        }}
      />

      <section className="relative mx-auto max-w-6xl px-6 py-20 text-neutral-900 dark:text-white">
        {/* Background Spiral */}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-30 [mask-image:radial-gradient(circle_at_center,rgba(255,255,255,1),rgba(255,255,255,0.1)_60%,transparent_75%)]"
          style={{ mixBlendMode: "screen" }}
        >
          <div ref={spiralRef} />
        </div>

        <header className="relative mb-10 flex items-end justify-between border-b border-neutral-200 dark:border-white/20 pb-6">
          <div>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">Student Voices</h2>
            <p className="mt-2 text-sm md:text-base text-neutral-600 dark:text-white/70">Success stories. Real results. Proven impact.</p>
          </div>
        </header>

        <div className="relative grid grid-cols-1 gap-3 md:grid-cols-6 auto-rows-[minmax(120px,auto)]">
          {testimonials.map((testimonial, i) => (
            <TestimonialCard 
              key={i} 
              span={spans[i]} 
              name={testimonial.name}
              exam={testimonial.exam}
              score={testimonial.score}
              quote={testimonial.quote}
              meta={testimonial.meta}
            />
          ))}
        </div>

        <footer className="relative mt-16 border-t border-neutral-200 dark:border-white/10 pt-6 text-xs text-neutral-500 dark:text-white/50">
          Real students, real results. See how Bodh AI transforms exam preparation.
        </footer>
      </section>
    </div>
  );
}

function TestimonialCard({ span = "", name, exam, score, quote, meta }) {
  // Generate consistent avatar colors based on name that match the theme
  const getAvatarClass = (name) => {
    const firstChar = name.charAt(0).toUpperCase();
    const charCode = firstChar.charCodeAt(0);
    
    // Create different color combinations that work with the theme
    const colorVariants = [
      "bg-neutral-800 dark:bg-neutral-200 text-white dark:text-neutral-900", // Neutral
      "bg-slate-700 dark:bg-slate-300 text-white dark:text-slate-900", // Slate  
      "bg-gray-700 dark:bg-gray-300 text-white dark:text-gray-900", // Gray
      "bg-stone-700 dark:bg-stone-300 text-white dark:text-stone-900", // Stone
      "bg-zinc-700 dark:bg-zinc-300 text-white dark:text-zinc-900", // Zinc
    ];
    
    return colorVariants[charCode % colorVariants.length];
  };

  const avatarClass = getAvatarClass(name);

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-black/40 p-5 transition hover:border-green-500/30 dark:hover:border-green-500/40 hover:bg-green-500/5 ${span}`}
    >
      <header className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarClass}`}>
            {name.charAt(0)}
          </div>
          <div>
            <h3 className="text-base font-semibold leading-tight text-neutral-900 dark:text-white">{name}</h3>
            <p className="text-xs text-neutral-600 dark:text-white/60">{exam}</p>
          </div>
        </div>
        {meta && (
          <span className="rounded-full border border-green-500/30 bg-green-500/5 px-2 py-0.5 text-[10px] uppercase tracking-wide text-green-700 dark:text-green-300">
            {meta}
          </span>
        )}
      </header>

      <div className="mb-3">
        <span className="text-xs uppercase tracking-[0.3em] text-neutral-500 dark:text-white/50">{score}</span>
      </div>

      <blockquote className="text-sm text-neutral-700 dark:text-white/70 leading-relaxed">
        &ldquo;{quote}&rdquo;
      </blockquote>

      {/* Hover outline mask */}
      <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100">
        <div
          className="absolute -inset-1 rounded-2xl border border-neutral-200 dark:border-white/10"
          style={{ 
            maskImage: "radial-gradient(180px_180px_at_var(--x,50%)_var(--y,50%),white,transparent)" 
          }}
        />
      </div>
    </article>
  );
}

export default TestimonialsSection;
export { TestimonialsSection };
