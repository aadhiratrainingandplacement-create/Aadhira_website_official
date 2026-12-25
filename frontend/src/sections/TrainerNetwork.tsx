import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Clock,
  Briefcase,
  HeartHandshake,
  BookOpen,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { m } from 'framer-motion';
import { TRAINER_OPPORTUNITIES } from '../data/company';

const benefitIcons = [
  <Clock className="w-5 h-5 text-brand-forest" key="clock" />,
  <GraduationCap className="w-5 h-5 text-brand-forest" key="grad" />,
  <Briefcase className="w-5 h-5 text-brand-forest" key="brief" />,
  <HeartHandshake className="w-5 h-5 text-brand-forest" key="handshake" />,
  <BookOpen className="w-5 h-5 text-brand-forest" key="book" />,
];

export const TrainerNetwork: React.FC = () => {
  return (
    <m.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="py-20 lg:py-28 bg-white"
      id="trainer-network"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="rounded-2xl bg-surface-leaf border border-border-neutral p-8 md:p-12 lg:p-16 shadow-subtle">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Info */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-border-neutral text-brand-forest font-bold text-xs uppercase tracking-wider">
                <Users className="w-4 h-4 text-brand-forest" />
                <span>Trainer Collaboration</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] lg:leading-[48px] font-extrabold text-on-surface tracking-tight">
                Share Your Knowledge.
                <br />
                <span className="text-brand-forest">Help Students Grow.</span>
              </h2>

              <p className="text-sm sm:text-base text-muted-text leading-relaxed">
                We invite experienced IT professionals, technical trainers, college
                faculty members, and subject-matter experts to collaborate with Aadhira.
                Deliver engaging technical sessions, mentor aspiring engineers, and shape
                the next generation of talent.
              </p>

              {/* Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {TRAINER_OPPORTUNITIES.map((opp, i) => (
                  <div key={opp.title} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-white border border-border-neutral flex items-center justify-center text-brand-forest flex-shrink-0 mt-0.5">
                      {benefitIcons[i % benefitIcons.length]}
                    </div>
                    <div>
                      <span className="text-xs sm:text-sm font-semibold text-on-surface block">
                        {opp.title}
                      </span>
                      <span className="text-[11px] text-muted-text">
                        {opp.description}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-4">
                <Link
                  to="/trainer"
                  className="inline-flex items-center justify-center px-8 py-3.5 rounded-lg bg-brand-dark hover:bg-brand-darker text-white font-semibold text-sm shadow-sm hover:shadow-md transition-all group"
                >
                  <span>Become a Trainer</span>
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Right Collaboration Gateway Card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-sm rounded-xl bg-white border border-border-neutral p-6 shadow-card space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border-neutral">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest">
                      <GraduationCap className="w-5 h-5 text-brand-forest" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-on-surface">
                        Trainer Collaboration
                      </h4>
                      <p className="text-[11px] text-muted-text">
                        Onboarding &amp; Mentorship
                      </p>
                    </div>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-leaf animate-pulse"></span>
                </div>

                <div className="space-y-2.5 text-xs text-on-surface-variant">
                  <div className="p-3 rounded-lg bg-surface-subtle border border-border-neutral flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-on-surface block">
                        1. Profile Submission
                      </span>
                      <span className="text-[10px] text-muted-text">
                        Share domain expertise and background
                      </span>
                    </div>
                    <span className="text-[11px] text-brand-forest font-bold whitespace-nowrap ml-2">
                      Step 1
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-surface-subtle border border-border-neutral flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-on-surface block">
                        2. Interaction &amp; Demo
                      </span>
                      <span className="text-[10px] text-muted-text">
                        Discuss curriculum and teaching approach
                      </span>
                    </div>
                    <span className="text-[11px] text-brand-forest font-bold whitespace-nowrap ml-2">
                      Step 2
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-surface-subtle border border-border-neutral flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-on-surface block">
                        3. Batch Engagement
                      </span>
                      <span className="text-[10px] text-muted-text">
                        Conduct college workshops and modules
                      </span>
                    </div>
                    <span className="text-[11px] text-brand-forest font-bold whitespace-nowrap ml-2">
                      Step 3
                    </span>
                  </div>
                </div>

                <div className="pt-2 text-center text-[11px] font-semibold text-muted-text uppercase tracking-wider">
                  Opportunities in technical &amp; non-technical domains
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </m.section>
  );
};
