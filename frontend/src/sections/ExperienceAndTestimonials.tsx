import React from 'react';
import { Quote, Landmark, Users } from 'lucide-react';
import { COMPANY_STATS, CLIENT_TESTIMONIALS } from '../data/company';
import { SectionHeader } from '../components/SectionHeader';

export const ExperienceAndTestimonials: React.FC = () => {
  return (
    <section className="py-20 bg-surface-subtle border-t border-border-subtle">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section 12: Experience Statistics */}
        <div className="mb-16">
          <SectionHeader
            badge="EXPERIENCE"
            title="Institutional Reach &amp; Impact"
            description="Aadhira has collaborated with college cohorts and students across academic disciplines to deliver impactful training."
            align="center"
          />

          <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-6 sm:p-8 rounded-2xl bg-white border border-border-neutral shadow-subtle text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest mx-auto mb-3">
                <Landmark className="w-6 h-6" />
              </div>
              <div className="font-display text-4xl font-extrabold text-brand-forest">
                {COMPANY_STATS.colleges}
              </div>
              <div className="text-sm font-bold text-on-surface">
                {COMPANY_STATS.collegesLabel}
              </div>
              <p className="text-[11px] text-muted-text">
                Institutions reached across collegiate training drives
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-white border border-border-neutral shadow-subtle text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest mx-auto mb-3">
                <Users className="w-6 h-6" />
              </div>
              <div className="font-display text-4xl font-extrabold text-brand-forest">
                {COMPANY_STATS.candidates}
              </div>
              <div className="text-sm font-bold text-on-surface">
                {COMPANY_STATS.candidatesLabel}
              </div>
              <p className="text-[11px] text-muted-text">
                Students prepared for recruitment opportunities
              </p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <span className="inline-block text-[11px] text-muted-text bg-white px-3 py-1 rounded-full border border-border-neutral">
              * Note: {COMPANY_STATS.note}
            </span>
          </div>
        </div>

        {/* Section 13: Real Testimonial from Client Website */}
        <div className="max-w-4xl mx-auto pt-8 border-t border-border-neutral/80">
          <div className="text-center mb-10">
            <span className="text-xs font-bold tracking-widest text-brand-forest uppercase block mb-2">
              FEEDBACK FROM ACADEMIC LEADERSHIP
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-on-surface">
              What Institutions Say About Aadhira
            </h3>
          </div>

          {CLIENT_TESTIMONIALS.map((t, idx) => (
            <div
              key={idx}
              className="p-8 sm:p-10 rounded-2xl bg-white border border-border-neutral shadow-card relative overflow-hidden"
            >
              <Quote className="w-16 h-16 text-brand-leaf/15 absolute -top-2 -left-2 pointer-events-none" />

              <div className="relative z-10 space-y-5">
                <p className="text-sm sm:text-base text-on-surface leading-relaxed whitespace-pre-line italic">
                  "{t.quote}"
                </p>

                <div className="pt-4 border-t border-border-neutral flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-leaf border border-brand-leaf/30 flex items-center justify-center text-brand-forest font-bold text-sm">
                    {t.author.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-on-surface">{t.author}</h4>
                    <p className="text-xs text-muted-text">{t.role}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
