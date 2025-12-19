'use client';

import dynamic from 'next/dynamic';
import { useRouter } from "next/navigation";
import Image from "next/image";
import { HeroOrbitDeck } from "@/components/ui/hero-modern";

// Dynamic imports to optimize initial load time
const BentoSection = dynamic(() => import('@/components/ui/bento-monochrome').then(mod => mod.BentoSection), {
  loading: () => <div className="min-h-screen w-full bg-slate-50 dark:bg-neutral-950" />
});
const FAQ1 = dynamic(() => import('@/components/ui/faq-monochrome').then(mod => mod.FAQ1));

const TextHoverEffect = dynamic(() => import('@/components/ui/text-hover-effect').then(mod => mod.TextHoverEffect), {
  ssr: false,
  loading: () => <div className="h-96 w-full" />
});

export default function Homepage() {
  const router = useRouter();

  const handleSignup = () => {
    router.push('/sign-up');
  };

  const handleLogin = () => {
    router.push('/login');
  };

  return (
    <>
      <style jsx>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        
        .font-pj {
          font-family: 'Inter', sans-serif;
        }
        
        .font-inter {
          font-family: 'Inter', sans-serif;
        }
        
        .gradient-text {
          background: linear-gradient(94deg, #0B4B20 11.48%, #B8D04F 91.04%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .monochrome-card {
          transition: all 0.4s cubic-bezier(0.22, 0.68, 0, 1);
        }

        .monochrome-card:hover {
          transform: translateY(-4px);
        }

        .testimonial-glow {
          position: relative;
          overflow: hidden;
        }

        .testimonial-glow::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(255,255,255,0.1), transparent 60%);
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }

        .testimonial-glow:hover::before {
          opacity: 1;
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        .floating {
          animation: float 6s ease-in-out infinite;
        }

        .grid-pattern {
          background-image: 
            linear-gradient(to right, rgba(15,15,15,0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(15,15,15,0.05) 1px, transparent 1px);
          background-size: 20px 20px;
        }

        .dark .grid-pattern {
          background-image: 
            linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px);
        }
      `}</style>

      {/* Modern Hero Section */}
      <HeroOrbitDeck onSignup={handleSignup} onLogin={handleLogin} />

      {/* Features Bento Section */}
      <BentoSection />

      {/* Mission Section - Making Education Free */}
      <section className="relative py-12 sm:py-16 md:py-24 bg-slate-100 dark:bg-neutral-950 text-neutral-900 dark:text-white overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-30"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-100/50 dark:via-neutral-950/50 to-transparent"></div>

        <div className="relative z-10 px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 sm:gap-3 rounded-full px-3 sm:px-4 py-2 text-xs uppercase tracking-[0.3em] sm:tracking-[0.4em] bg-green-500/5 border border-green-500/30 text-green-700 dark:text-green-300 mb-6 sm:mb-8">
              <span className="h-1 w-8 sm:w-12 rounded-full bg-green-500/40" />
              <span className="text-xs sm:text-xs">Our Mission</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight mb-4 sm:mb-6 px-2">
              Making education free for every deserving kid.
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 text-base sm:text-lg max-w-2xl mx-auto px-4">
              We believe that every child deserves access to quality education, regardless of their financial background. Join us in democratizing learning through AI.
            </p>
          </div>

          <div className="flex justify-center max-w-4xl mx-auto">
            {/* Mission Card */}
            <div className="monochrome-card relative rounded-2xl sm:rounded-3xl border border-green-500/40 bg-white dark:bg-white/10 p-6 sm:p-12 backdrop-blur-sm w-full max-w-lg">
              <div className="absolute -top-2 sm:-top-3 left-1/2 transform -translate-x-1/2">
                <div className="bg-green-500 text-white px-3 sm:px-4 py-1 rounded-full text-xs font-medium uppercase tracking-[0.2em]">
                  Free Access
                </div>
              </div>

              <div className="mb-6 sm:mb-10 mt-2 sm:mt-0 text-center">
                <div className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-neutral-600 dark:text-white/60 mb-3 sm:mb-6">Education for All</div>
                <div className="text-4xl sm:text-6xl font-bold mb-3 text-green-500">FREE</div>
                <div className="text-neutral-600 dark:text-white/60 text-sm sm:text-lg">for deserving students</div>
              </div>

              <ul className="space-y-4 sm:space-y-5 mb-8 sm:mb-10">
                <li className="flex items-start gap-3 sm:gap-4 text-sm sm:text-base">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500 flex-shrink-0 mt-2"></div>
                  <span>Personalized AI tutoring and mock tests</span>
                </li>
                <li className="flex items-start gap-3 sm:gap-4 text-sm sm:text-base">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500 flex-shrink-0 mt-2"></div>
                  <span>Unlimited personalized tests and analytics</span>
                </li>
                <li className="flex items-start gap-3 sm:gap-4 text-sm sm:text-base">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500 flex-shrink-0 mt-2"></div>
                  <span>Smart study planner and progress tracking</span>
                </li>
                <li className="flex items-start gap-3 sm:gap-4 text-sm sm:text-base">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500 flex-shrink-0 mt-2"></div>
                  <span>Priority support and guidance</span>
                </li>
                <li className="flex items-start gap-3 sm:gap-4 text-sm sm:text-base">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500 flex-shrink-0 mt-2"></div>
                  <span>No hidden costs, completely free forever</span>
                </li>
              </ul>

              <button
                onClick={handleSignup}
                className="w-full py-4 sm:py-4 px-6 rounded-full bg-green-500 text-white hover:bg-green-600 transition-all duration-300 text-base font-medium"
              >
                Apply for Free Access
              </button>

              <p className="text-center text-xs text-neutral-500 dark:text-white/50 mt-4 px-2">
                Need-based application process • No income verification required
              </p>
            </div>
          </div>

          <div className="text-center mt-12 sm:mt-16">
            <p className="text-neutral-600 dark:text-white/60 text-sm px-4 max-w-3xl mx-auto">
              <span className="block sm:inline">We partner with schools and NGOs to identify deserving students</span>
              <span className="hidden sm:inline"> • </span>
              <span className="block sm:inline">Self-nomination also welcome</span>
              <span className="hidden sm:inline"> • </span>
              <span className="block sm:inline">Empowering dreams through education</span>
            </p>
          </div>
        </div>
      </section>



      {/* FAQ Section - Monochrome Theme */}
      <FAQ1 />

      {/* CTA Section - Monochrome Theme */}
      <section className="relative py-16 sm:py-20 md:py-24 bg-slate-100 dark:bg-neutral-950 text-neutral-900 dark:text-white overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-30"></div>
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-neutral-900/5 dark:bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-neutral-900/5 dark:bg-white/5 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 px-4 mx-auto max-w-4xl sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 sm:gap-3 rounded-full px-3 sm:px-4 py-2 text-xs uppercase tracking-[0.3em] sm:tracking-[0.4em] bg-green-500/5 border border-green-500/30 text-green-700 dark:text-green-300 mb-6 sm:mb-8">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-xs">Ready to start</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight mb-4 sm:mb-6 px-2">
            Transform your exam preparation journey today.
          </h2>

          <p className="text-neutral-600 dark:text-white/70 text-base sm:text-lg max-w-2xl mx-auto mb-8 sm:mb-12 px-4">
            Join thousands of students who have achieved their dream scores with our AI-powered personalized learning platform. Start learning for free today.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-6 sm:mb-8 px-4">
            <button
              onClick={handleSignup}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-neutral-900 dark:bg-white text-white dark:text-black rounded-full font-medium hover:bg-neutral-800 dark:hover:bg-white/90 transition-all duration-300 text-sm uppercase tracking-[0.1em]"
            >
              Get Started Free
            </button>
            <button
              onClick={handleLogin}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 border border-neutral-300 dark:border-white/20 text-neutral-900 dark:text-white rounded-full font-medium hover:bg-neutral-200 dark:hover:bg-white/10 transition-all duration-300 text-sm uppercase tracking-[0.1em]"
            >
              Login to Account
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-8 text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-white/50 px-4">
            <span>Completely free</span>
            <span className="hidden sm:inline">•</span>
            <span>No credit card required</span>
            <span className="hidden sm:inline">•</span>
            <span>Start learning instantly</span>
          </div>
        </div>
      </section>

      {/* Footer - Monochrome Theme */}
      <footer className="relative py-12 sm:py-16 bg-slate-100 dark:bg-neutral-950 text-neutral-900 dark:text-white border-t border-green-500/20 overflow-hidden">
        {/* Background Text Effect */}
        <div className="absolute inset-0 flex items-center justify-center opacity-5 dark:opacity-8">
          <div className="w-full h-96 max-w-none">
            <TextHoverEffect text="BodhAI" fontSize={220} duration={0.5} />
          </div>
        </div>

        <div className="relative z-10 px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mb-6 sm:mb-8">
              <Image
                className="w-auto h-6 sm:h-8 mx-auto opacity-80"
                src="/Bodh_Main_Full.png"
                alt="Bodh AI"
                width={200}
                height={32}
              />
            </div>

            <p className="text-neutral-600 dark:text-neutral-400 text-sm sm:text-sm mb-6 sm:mb-8 max-w-md mx-auto px-4">
              Empowering students to achieve their dreams through AI-powered personalized learning.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 mb-6 sm:mb-8 text-xs uppercase tracking-[0.2em]">
              <a href="#" className="text-neutral-600 dark:text-neutral-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="text-neutral-600 dark:text-neutral-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">
                Terms of Service
              </a>
              <a href="#" className="text-neutral-600 dark:text-neutral-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">
                Contact Support
              </a>
            </div>

            <div className="text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-[0.2em]">
              © 2024 Bodh AI. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
