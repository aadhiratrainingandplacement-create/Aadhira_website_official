import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PLACEMENT_STAGES, PREP_PILLARS } from '../data/career';
import { SectionHeader } from '../components/SectionHeader';

export const PlacementSolutions: React.FC = () => {
  return (
    <section
      className="py-20 lg:py-28 bg-white border-y border-border-subtle"
      id="placement"
    >
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader
          align="center"
          badge="PLACEMENT SOLUTIONS"
          title="Structured Placement Assistance"
          description="A practical 4-stage preparation pipeline designed to build confidence, sharpen problem solving, and support students during campus recruitment."
        />

        {/* 4-Stage Process Visualization */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16 relative">
          {PLACEMENT_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="p-6 rounded-xl bg-surface-subtle border border-border-neutral shadow-subtle flex flex-col justify-between relative hover:shadow-hover transition-all duration-300"
            >
              <div>
                <div className="w-10 h-10 rounded-full bg-brand-forest text-white font-extrabold flex items-center justify-center mb-4 text-sm shadow-sm">
                  {stage.step}
                </div>

                <h3 className="text-base font-bold text-on-surface mb-2 font-display">
                  {stage.title}
                </h3>

                <p className="text-xs sm:text-sm text-muted-text leading-relaxed">
                  {stage.description}
                </p>
              </div>

              <div className="mt-6 pt-3 border-t border-border-neutral text-[11px] font-bold text-brand-forest uppercase tracking-wider">
                {stage.tag}
              </div>
            </div>
          ))}
        </div>

        {/* 5 Preparation Pillars Strip */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {PREP_PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="p-4 rounded-lg bg-surface-subtle border border-border-neutral hover:border-brand-leaf/40 transition-colors"
            >
              <h4 className="text-xs font-bold uppercase text-brand-forest mb-1">
                {pillar.title}
              </h4>
              <p className="text-xs text-muted-text">{pillar.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/placement"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-brand-dark hover:bg-brand-darker text-white font-semibold text-sm transition-all shadow-sm group"
          >
            <span>Explore Placement Assistance</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
};
