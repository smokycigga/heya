"use client";

import { Brain, Target, Clock, Users, Award, Zap } from "lucide-react";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { cn } from "@/lib/utils";

export function WhyUsSection() {
  return (
    <section className="py-20 bg-gray-50">
      <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <h2 className="text-3xl font-bold leading-tight text-gray-900 sm:text-4xl lg:text-5xl font-pj">
            Why Students Choose Bodh AI
          </h2>
          <p className="max-w-lg mx-auto mt-4 text-base leading-relaxed text-gray-600 font-inter">
            Experience the future of exam preparation with our revolutionary AI-powered platform
          </p>
        </div>

        <ul className="grid grid-cols-1 grid-rows-none gap-4 md:grid-cols-12 md:grid-rows-3 lg:gap-4 xl:max-h-[34rem] xl:grid-rows-2">
          <GridItem
            area="md:[grid-area:1/1/2/7] xl:[grid-area:1/1/2/5]"
            icon={<Brain className="h-4 w-4" />}
            title="AI-Powered Personalization"
            description="Our advanced AI analyzes your learning patterns and creates personalized study plans that adapt to your unique needs and pace."
          />
          <GridItem
            area="md:[grid-area:1/7/2/13] xl:[grid-area:2/1/3/5]"
            icon={<Target className="h-4 w-4" />}
            title="Precision Targeting"
            description="Focus on your weak areas with laser precision. Our system identifies knowledge gaps and provides targeted practice to maximize your improvement."
          />
          <GridItem
            area="md:[grid-area:2/1/3/7] xl:[grid-area:1/5/3/8]"
            icon={<Clock className="h-4 w-4" />}
            title="24/7 Availability"
            description="Study anytime, anywhere. Our AI tutor is available round the clock to help you with doubts and provide instant feedback on your progress."
          />
          <GridItem
            area="md:[grid-area:2/7/3/13] xl:[grid-area:1/8/2/13]"
            icon={<Users className="h-4 w-4" />}
            title="10,000+ Success Stories"
            description="Join thousands of students who have achieved their dream scores. Our proven track record speaks for itself with 95% success rate."
          />
          <GridItem
            area="md:[grid-area:3/1/4/13] xl:[grid-area:2/8/3/13]"
            icon={<Award className="h-4 w-4" />}
            title="Proven Results"
            description="Average score improvement of 40+ percentile points. Our students consistently outperform traditional coaching methods."
          />
        </ul>
      </div>
    </section>
  );
}

const GridItem = ({ area, icon, title, description }) => {
  return (
    <li className={cn("min-h-[14rem] list-none", area)}>
      <div className="relative h-full rounded-[1.25rem] border-[0.75px] border-gray-200 p-2 md:rounded-[1.5rem] md:p-3">
        <GlowingEffect
          spread={40}
          glow={true}
          disabled={false}
          proximity={64}
          inactiveZone={0.01}
          borderWidth={3}
        />
        <div className="relative flex h-full flex-col justify-between gap-6 overflow-hidden rounded-xl border-[0.75px] bg-white p-6 shadow-sm">
          <div className="relative flex flex-1 flex-col justify-between gap-3">
            <div className="w-fit rounded-lg border-[0.75px] border-gray-200 bg-gradient-to-r from-green-50 to-lime-50 p-2">
              <div className="text-green-600">
                {icon}
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="pt-0.5 text-xl leading-[1.375rem] font-semibold font-sans tracking-[-0.04em] md:text-2xl md:leading-[1.875rem] text-balance text-gray-900">
                {title}
              </h3>
              <p className="font-sans text-sm leading-[1.125rem] md:text-base md:leading-[1.375rem] text-gray-600">
                {description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
};
