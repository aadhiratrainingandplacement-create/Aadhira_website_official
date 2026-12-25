import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Handshake, CheckCircle2, ArrowRight } from 'lucide-react';
import { m } from 'framer-motion';
import { INSTITUTIONAL_SERVICES } from '../data/company';

export const InstitutionalPartnership: React.FC = () => {
  return (
    <m.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="py-20 lg:py-28 bg-surface-subtle border-y border-border-subtle"
      id="institutional"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-leaf border border-border-neutral">
              <Landmark className="w-4 h-4 text-brand-forest" />
              <span className="text-xs font-bold tracking-widest text-brand-forest uppercase">
                COLLEGES &amp; INSTITUTIONS
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Training Programs for Colleges &amp; Institutions
            </h2>

            <p className="text-sm sm:text-base text-muted-text leading-relaxed">
              Aadhira partners with engineering colleges, arts and science colleges, and
              educational institutions to provide structured student training programs,
              hands-on workshops, and placement preparation drives.
            </p>

            <div className="space-y-3">
              <m.div
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="p-4 rounded-xl bg-white border border-border-neutral flex items-start gap-4 shadow-subtle hover:border-brand-leaf/40 transition-colors"
              >
                <CheckCircle2 className="w-5 h-5 text-brand-leaf flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-on-surface font-display">
                    Semester-Aligned Curriculum
                  </h3>
                  <p className="text-xs text-muted-text mt-0.5">
                    We adapt training hours, course syllabi, and practice sessions to smoothly
                    complement your academic calendar.
                  </p>
                </div>
              </m.div>

              <m.div
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="p-4 rounded-xl bg-white border border-border-neutral flex items-start gap-4 shadow-subtle hover:border-brand-leaf/40 transition-colors"
              >
                <CheckCircle2 className="w-5 h-5 text-brand-leaf flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-on-surface font-display">
                    Dedicated Trainer Faculty
                  </h3>
                  <p className="text-xs text-muted-text mt-0.5">
                    Experienced subject matter trainers handle interactive instruction, code
                    debugging, and student doubts directly.
                  </p>
                </div>
              </m.div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-lg bg-brand-forest hover:bg-brand-dark text-white font-semibold text-sm transition-all shadow-sm group"
              >
                <span>Partner With Us</span>
                <Handshake className="ml-2 w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right Blueprint Card */}
          <div className="lg:col-span-6">
            <div className="p-8 rounded-2xl bg-white border border-border-neutral shadow-card space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-border-neutral">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-forest">
                    Institutional Offerings
                  </span>
                  <h3 className="text-base font-bold text-on-surface mt-0.5 font-display">
                    How We Support Your Campus
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded bg-surface-leaf text-brand-forest font-bold text-xs border border-border-neutral">
                  Colleges &amp; Departments
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                {INSTITUTIONAL_SERVICES.map((srv) => (
                  <m.div
                    key={srv.title}
                    whileHover={{ y: -2, transition: { duration: 0.2 } }}
                    className="p-3.5 rounded-lg bg-surface-subtle border border-border-neutral/70 hover:bg-white hover:border-brand-leaf/40 transition-colors"
                  >
                    <strong className="text-on-surface block mb-1 text-xs">
                      {srv.title}
                    </strong>
                    <span className="text-muted-text text-[11px] leading-relaxed">
                      {srv.description}
                    </span>
                  </m.div>
                ))}
              </div>

              <div className="pt-4 border-t border-border-neutral flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-muted-text">
                  Looking to schedule training for your department?
                </span>
                <Link
                  to="/contact"
                  className="text-xs font-bold text-brand-forest hover:underline flex items-center gap-1 group"
                >
                  <span>Connect with Institutional Desk</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </m.section>
  );
};
