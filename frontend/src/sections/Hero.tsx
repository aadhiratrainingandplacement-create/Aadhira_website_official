import React from 'react';
import { ArrowRight, Code, Brain, Briefcase, CheckCircle2 } from 'lucide-react';
import heroTrainerImg from '../assets/hero-trainer.jpg';
import { Button } from '../components/Button';
import { scrollToSection } from '../utils/scroll';

export const Hero: React.FC = () => {
  return (
    <section className="relative bg-white pt-12 pb-20 lg:pt-16 lg:pb-28 overflow-hidden">
      {/* Soft ambient organic radial glow */}
      <div className="absolute -top-32 left-1/4 w-[600px] h-[400px] bg-brand-leaf/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-20 right-10 w-[500px] h-[350px] bg-brand-forest/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Content */}
          <div className="lg:col-span-6 flex flex-col items-start space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-leaf border border-border-neutral">
              <span className="w-2 h-2 rounded-full bg-brand-leaf"></span>
              <span className="text-xs font-bold tracking-widest text-brand-forest uppercase">
                TRAINING &amp; PLACEMENT
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] lg:leading-[62px] font-extrabold text-on-surface tracking-tight">
              Empowering Skills.
              <br />
              <span className="text-brand-forest">Building Careers.</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-text max-w-xl leading-relaxed">
              Industry-relevant training, skill development and placement assistance
              designed to help students build practical skills and achieve their career
              goals.
            </p>

            {/* Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button
                variant="primary"
                size="lg"
                to="/application"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Apply Now
              </Button>

              <button
                type="button"
                onClick={() => scrollToSection('#training')}
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface font-semibold text-sm tracking-wide transition-all shadow-sm"
              >
                Explore Courses
              </button>
            </div>

            {/* Value Pillars Row */}
            <div className="pt-6 grid grid-cols-3 gap-3 sm:gap-4 w-full border-t border-border-neutral/70">
              <div className="p-3 bg-surface-subtle rounded-lg border border-border-neutral/60 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left">
                <Code className="w-5 h-5 text-brand-forest flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-on-surface">
                    Technical Training
                  </div>
                  <div className="text-[11px] text-muted-text leading-tight">
                    Practical, industry-focused learning
                  </div>
                </div>
              </div>

              <div className="p-3 bg-surface-subtle rounded-lg border border-border-neutral/60 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left">
                <Brain className="w-5 h-5 text-brand-forest flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-on-surface">
                    Skill Development
                  </div>
                  <div className="text-[11px] text-muted-text leading-tight">
                    Build technical &amp; professional skills
                  </div>
                </div>
              </div>

              <div className="p-3 bg-surface-subtle rounded-lg border border-border-neutral/60 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left">
                <Briefcase className="w-5 h-5 text-brand-forest flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-on-surface">
                    Placement Assistance
                  </div>
                  <div className="text-[11px] text-muted-text leading-tight">
                    Prepare for recruitment drives
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Hero Visual Composition */}
          <div className="lg:col-span-6 relative">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Decorative backing frame */}
              <div className="absolute -inset-2 rounded-2xl bg-gradient-to-tr from-brand-forest/15 to-brand-leaf/10 -rotate-1"></div>

              <div className="relative rounded-xl overflow-hidden shadow-card border border-border-neutral bg-white">
                <img
                  src={heroTrainerImg}
                  alt="Aadhira Training and Placement session with engaged students"
                  className="w-full aspect-[4/3] object-cover"
                />

                {/* Floating credential card */}
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-lg border border-border-neutral shadow-lg flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-surface-leaf border border-brand-leaf/30 flex items-center justify-center text-brand-forest flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-brand-leaf" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-leaf block">
                      Quality Training Programs
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                      Hands-on workshops, real-world projects &amp; mentorship
                    </h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
