import React, { useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import {
  accreditations,
  hiringPartners,
  partnerColleges,
} from '../data/partners';
import type { PartnerItem } from '../data/partners';
import { ShieldCheck, Building2, GraduationCap, Pause, Play } from 'lucide-react';
import { m } from 'framer-motion';

const PartnerCard: React.FC<{ item: PartnerItem; isDuplicate?: boolean }> = ({
  item,
  isDuplicate,
}) => {
  return (
    <div
      aria-hidden={isDuplicate ? true : undefined}
      className={`w-[220px] h-[115px] flex-shrink-0 mr-4 flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-border-neutral shadow-subtle hover:shadow-hover hover:border-brand-leaf/40 transition-all select-none ${
        isDuplicate ? 'marquee-duplicate' : ''
      }`}
    >
      {item.logo ? (
        <div className="h-10 w-full flex items-center justify-center mb-1.5 px-2">
          <img
            src={item.logo}
            alt={`${item.name} logo`}
            loading="lazy"
            className="max-h-10 max-w-[150px] object-contain"
          />
        </div>
      ) : (
        <div className="w-9 h-9 rounded-full bg-surface-leaf border border-brand-leaf/30 text-brand-forest font-bold text-xs flex items-center justify-center flex-shrink-0 mb-1.5 shadow-sm">
          {item.initials}
        </div>
      )}
      <span className="text-xs font-semibold text-on-surface text-center line-clamp-2 px-1 leading-tight">
        {item.name}
      </span>
      {item.location && (
        <span className="text-[10px] text-muted-text mt-0.5 tracking-wide">
          {item.location}
        </span>
      )}
    </div>
  );
};

export const PartnersAndRecognitions: React.FC = () => {
  const [isHiringPaused, setIsHiringPaused] = useState(false);
  const [isCollegesPaused, setIsCollegesPaused] = useState(false);

  return (
    <m.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="py-20 bg-surface-subtle border-y border-border-subtle"
      id="partners"
    >
      <div className="max-w-7xl mx-auto px-6 space-y-16">
        {/* Main Section Header */}
        <SectionHeader
          badge="PARTNERS &amp; RECOGNITIONS"
          badgeType="line"
          title="Our Partners &amp; Recognitions"
          description="Recognized by international accreditation bodies and trusted by prestigious colleges, universities, and industry hiring partners."
          align="center"
        />

        {/* ROW 1: Accreditations (Static, Centred, Not Animated) */}
        <div className="space-y-6">
          <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-forest">
            <ShieldCheck className="w-4 h-4 text-brand-leaf" />
            <span>Accreditations &amp; Quality Certifications</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {accreditations.map((acc) => (
              <m.div
                key={acc.name}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="p-6 rounded-2xl bg-white border border-border-neutral shadow-subtle hover:shadow-hover transition-all flex flex-col items-center text-center space-y-4"
              >
                <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center p-2 rounded-xl bg-surface-subtle/50">
                  <img
                    src={acc.badge}
                    alt={acc.alt}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <h4 className="font-display text-sm font-bold text-on-surface leading-tight">
                  {acc.name}
                </h4>
              </m.div>
            ))}
          </div>
        </div>

        {/* ROW 2: Hiring Partners (Horizontally scrolling marquee, moves left) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-forest">
              <Building2 className="w-4 h-4 text-brand-leaf" />
              <span>Key Hiring Partners</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-muted-text hidden sm:inline">
                Corporate recruitment network
              </span>
              <button
                type="button"
                onClick={() => setIsHiringPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold border border-border-neutral bg-white hover:bg-surface-subtle text-brand-forest transition-colors shadow-xs"
                aria-label={
                  isHiringPaused
                    ? 'Resume hiring partners marquee'
                    : 'Pause hiring partners marquee'
                }
              >
                {isHiringPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-brand-leaf fill-current" />
                    <span>Play</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-brand-leaf fill-current" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="marquee-container overflow-hidden relative py-2">
            <div
              className="animate-marquee-left flex"
              style={{ animationPlayState: isHiringPaused ? 'paused' : undefined }}
            >
              {hiringPartners.map((item, idx) => (
                <PartnerCard key={`hiring-${idx}`} item={item} />
              ))}
              {hiringPartners.map((item, idx) => (
                <PartnerCard key={`hiring-dup-${idx}`} item={item} isDuplicate />
              ))}
            </div>
          </div>
        </div>

        {/* ROW 3: Partner Colleges (Horizontally scrolling marquee, moves right) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-forest">
              <GraduationCap className="w-4 h-4 text-brand-leaf" />
              <span>Academic Partner Colleges &amp; Universities</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-muted-text hidden sm:inline">
                Campus training programs delivered
              </span>
              <button
                type="button"
                onClick={() => setIsCollegesPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold border border-border-neutral bg-white hover:bg-surface-subtle text-brand-forest transition-colors shadow-xs"
                aria-label={
                  isCollegesPaused
                    ? 'Resume partner colleges marquee'
                    : 'Pause partner colleges marquee'
                }
              >
                {isCollegesPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-brand-leaf fill-current" />
                    <span>Play</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-brand-leaf fill-current" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="marquee-container overflow-hidden relative py-2">
            <div
              className="animate-marquee-right flex"
              style={{ animationPlayState: isCollegesPaused ? 'paused' : undefined }}
            >
              {partnerColleges.map((item, idx) => (
                <PartnerCard key={`college-${idx}`} item={item} />
              ))}
              {partnerColleges.map((item, idx) => (
                <PartnerCard key={`college-dup-${idx}`} item={item} isDuplicate />
              ))}
            </div>
          </div>
        </div>
      </div>
    </m.section>
  );
};
