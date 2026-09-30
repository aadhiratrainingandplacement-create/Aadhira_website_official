import React, { useEffect } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { Card } from '../components/Card';
import { TrainerNetwork as TrainerSection } from '../sections/TrainerNetwork';
import { ApplicationGateway } from '../sections/ApplicationGateway';
import { Clock, GraduationCap, Briefcase, HeartHandshake, BookOpen, CheckCircle2 } from 'lucide-react';
import { TRAINER_OPPORTUNITIES } from '../data/company';

const benefitIcons = [
  <Clock className="w-5 h-5 text-brand-forest" key="clock" />,
  <GraduationCap className="w-5 h-5 text-brand-forest" key="grad" />,
  <Briefcase className="w-5 h-5 text-brand-forest" key="brief" />,
  <HeartHandshake className="w-5 h-5 text-brand-forest" key="handshake" />,
  <BookOpen className="w-5 h-5 text-brand-forest" key="book" />,
];

export const Trainer: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="w-full">
      {/* Header */}
      <section className="py-16 lg:py-24 bg-surface-subtle border-b border-border-neutral">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="JOIN AS A TRAINER"
            title="Become a Trainer with Aadhira"
            description="Share your knowledge. Help students grow. We invite experienced software professionals, corporate trainers, faculty members, and technical mentors to collaborate with us."
          />
        </div>
      </section>

      {/* Trainer Section */}
      <TrainerSection />

      {/* Benefits Grid */}
      <section className="py-20 bg-surface-subtle border-y border-border-subtle">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            align="center"
            badge="OPPORTUNITIES"
            title="Why Collaborate With Aadhira"
            description="Focus on high-quality instruction while we manage institutional coordination, student batches, and training schedules."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TRAINER_OPPORTUNITIES.map((opp, i) => (
              <Card key={opp.title} className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center">
                  {benefitIcons[i % benefitIcons.length]}
                </div>
                <h4 className="font-display text-base font-bold text-on-surface">
                  {opp.title}
                </h4>
                <p className="text-xs sm:text-sm text-muted-text leading-relaxed">
                  {opp.description}
                </p>
                <div className="pt-2 flex items-center gap-1.5 text-[11px] font-bold text-brand-forest">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-leaf" />
                  <span>Trainer Benefit</span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Application Gateway for Trainers */}
      <ApplicationGateway isStandalonePage />
    </div>
  );
};
