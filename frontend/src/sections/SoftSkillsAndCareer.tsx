import React from 'react';
import {
  MessageSquare,
  Smile,
  Compass,
  CheckCircle2,
  FileText,
  Users2,
  Briefcase,
  Search,
  Award,
  Target,
} from 'lucide-react';
import {
  COMMUNICATION_SKILLS,
  PERSONALITY_DEVELOPMENT,
  CAREER_EMPLOYABILITY_TOPICS,
} from '../data/career';
import { SectionHeader } from '../components/SectionHeader';

const careerIcons = [
  <FileText className="w-5 h-5 text-brand-forest" key="file" />,
  <Users2 className="w-5 h-5 text-brand-forest" key="users" />,
  <Briefcase className="w-5 h-5 text-brand-forest" key="briefcase" />,
  <Search className="w-5 h-5 text-brand-forest" key="search" />,
  <Award className="w-5 h-5 text-brand-forest" key="award" />,
  <Target className="w-5 h-5 text-brand-forest" key="target" />,
];

export const SoftSkillsAndCareer: React.FC = () => {
  return (
    <section className="py-20 lg:py-28 bg-surface-subtle border-y border-border-subtle" id="soft-skills">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section 7 Header: Communication & Soft Skills */}
        <SectionHeader
          badge="BEYOND CODE"
          badgeType="line"
          title="Communication &amp; Soft Skills"
          description="Technical competence reaches its full potential when paired with confident communication, effective teamwork, and workplace poise."
        />

        {/* 2-Column Grid: Communication Skills vs. Personality Development */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-20">
          {/* Card 1: Communication Skills */}
          <div className="p-8 rounded-2xl bg-white border border-border-neutral shadow-subtle flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-border-neutral">
                <div className="w-10 h-10 rounded-xl bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-on-surface">
                    Communication Skills
                  </h3>
                  <p className="text-xs text-muted-text">
                    Verbal fluency, business writing, and articulate presentations
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {COMMUNICATION_SKILLS.map((item) => (
                  <div key={item.title} className="p-3.5 rounded-lg bg-surface-subtle border border-border-neutral/60">
                    <div className="font-bold text-on-surface mb-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-leaf flex-shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-[11px] text-muted-text leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card 2: Personality Development */}
          <div className="p-8 rounded-2xl bg-white border border-border-neutral shadow-subtle flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-border-neutral">
                <div className="w-10 h-10 rounded-xl bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest">
                  <Smile className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-on-surface">
                    Personality Development
                  </h3>
                  <p className="text-xs text-muted-text">
                    Time management, self-awareness, confidence, and leadership
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {PERSONALITY_DEVELOPMENT.map((item) => (
                  <div key={item.title} className="p-3.5 rounded-lg bg-surface-subtle border border-border-neutral/60">
                    <div className="font-bold text-on-surface mb-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-leaf flex-shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-[11px] text-muted-text leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section 8: Career & Employability */}
        <div className="pt-8 border-t border-border-neutral/80" id="career-prep">
          <SectionHeader
            badge="EMPLOYABILITY"
            title="Prepare for Your Career"
            description="Build the technical, communication and professional skills needed to approach career opportunities with confidence."
            align="center"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CAREER_EMPLOYABILITY_TOPICS.map((topic, i) => (
              <div
                key={topic.title}
                className="p-6 rounded-xl bg-white border border-border-neutral shadow-subtle hover:shadow-hover transition-all space-y-3"
              >
                <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center">
                  {careerIcons[i % careerIcons.length] || (
                    <Compass className="w-5 h-5 text-brand-forest" />
                  )}
                </div>

                <h4 className="font-display text-base font-bold text-on-surface">
                  {topic.title}
                </h4>

                <p className="text-xs sm:text-sm text-muted-text leading-relaxed">
                  {topic.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
