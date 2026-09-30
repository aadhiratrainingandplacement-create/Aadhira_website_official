import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code,
  BarChart3,
  Cloud,
  Shield,
  Cpu,
  Wrench,
  Network,
  CheckSquare,
  Sparkles,
  FileSpreadsheet,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { TRAINING_CATEGORIES } from '../data/courses';
import { SectionHeader } from '../components/SectionHeader';

const categoryIcons: Record<string, React.ReactNode> = {
  Code: <Code className="w-6 h-6 text-brand-forest" />,
  BarChart3: <BarChart3 className="w-6 h-6 text-brand-forest" />,
  Cloud: <Cloud className="w-6 h-6 text-brand-forest" />,
  Shield: <Shield className="w-6 h-6 text-brand-forest" />,
  Cpu: <Cpu className="w-6 h-6 text-brand-forest" />,
  Wrench: <Wrench className="w-6 h-6 text-brand-forest" />,
  Network: <Network className="w-6 h-6 text-brand-forest" />,
  CheckSquare: <CheckSquare className="w-6 h-6 text-brand-forest" />,
  Sparkles: <Sparkles className="w-6 h-6 text-brand-forest" />,
  FileSpreadsheet: <FileSpreadsheet className="w-6 h-6 text-brand-forest" />,
};

const keyOfferings = [
  {
    title: 'Technical & Non-Technical Modules',
    desc: 'Balancing coding and engineering toolsets with verbal fluency and professional demeanor.',
  },
  {
    title: 'Industry-Relevant Curriculum',
    desc: 'Structured with practical, job-ready topics matching active campus hiring expectations.',
  },
  {
    title: 'Hands-on Workshops',
    desc: 'Active learning, live code reviews, and structured exercises rather than passive lectures.',
  },
  {
    title: 'Real-World Mini-Projects',
    desc: 'Capstone implementations that students can confidently showcase in technical interviews.',
  },
  {
    title: 'Mentorship & Guidance',
    desc: 'Direct interaction with experienced trainers and faculty dedicated to student growth.',
  },
];

export const TrainingSolutions: React.FC = () => {
  // Allow toggling expanded courses for each category
  const [expandedCategory, setExpandedCategory] = useState<string | null>(
    TRAINING_CATEGORIES[0].id
  );

  const toggleCategory = (id: string) => {
    setExpandedCategory((prev) => (prev === id ? null : id));
  };

  return (
    <section className="py-20 lg:py-28 bg-white" id="training">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <SectionHeader
          badge="TRAINING SOLUTIONS"
          title="Industry-Relevant Course Catalogue"
          description="Comprehensive training programs across 10 specialized domains, engineered to bridge the gap between classroom theory and industry capability."
          rightElement={
            <Link
              to="/application"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-dark hover:bg-brand-darker text-white text-xs font-semibold shadow-sm transition-all"
            >
              <span>Enroll in Training</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />

        {/* Top Feature Checklist & Context */}
        <div className="mb-14 p-6 sm:p-8 rounded-2xl bg-surface-subtle border border-border-neutral grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-forest">
              Pedagogy &amp; Approach
            </span>
            <h3 className="font-display text-2xl font-bold text-on-surface">
              Equipping College Students for the Modern Workforce
            </h3>
            <p className="text-xs sm:text-sm text-muted-text leading-relaxed">
              We design modular programs for college batches, individual learners, and
              institutional workshops. Our courses emphasize practical execution, problem
              solving, and interview readiness.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {keyOfferings.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-brand-leaf flex-shrink-0 mt-1" />
                <div>
                  <div className="text-xs font-bold text-on-surface">{item.title}</div>
                  <div className="text-[11px] text-muted-text leading-relaxed">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 10 Category Cards with Expandable Courses */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TRAINING_CATEGORIES.map((cat, idx) => {
            const isExpanded = expandedCategory === cat.id;

            return (
              <div
                key={cat.id}
                className={`rounded-xl border transition-all duration-200 flex flex-col justify-between ${
                  isExpanded
                    ? 'bg-surface-subtle border-brand-forest/40 shadow-card ring-1 ring-brand-forest/20'
                    : 'bg-white border-border-neutral shadow-subtle hover:shadow-hover'
                }`}
              >
                <div className="p-6">
                  {/* Category Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-leaf border border-border-neutral flex items-center justify-center">
                      {categoryIcons[cat.iconName] || (
                        <BookOpen className="w-6 h-6 text-brand-forest" />
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-brand-forest bg-surface-leaf px-2.5 py-1 rounded-full border border-border-neutral">
                      Category {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-on-surface mb-2">
                    {cat.title}
                  </h3>

                  <p className="text-xs text-muted-text leading-relaxed mb-4">
                    {cat.shortDescription}
                  </p>

                  {/* Expandable Course List */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-border-neutral/80 space-y-2 animate-fadeIn">
                      <span className="text-[11px] font-bold text-brand-forest uppercase tracking-wider block mb-2">
                        Included Modules:
                      </span>
                      <ul className="space-y-1.5 text-xs text-on-surface">
                        {cat.courses.map((course) => (
                          <li key={course} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-leaf mt-1.5 flex-shrink-0"></span>
                            <span className="leading-snug">{course}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Card Footer with Toggle Button */}
                <div className="p-4 px-6 border-t border-border-neutral/60 bg-white/50 rounded-b-xl flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-forest hover:text-brand-dark transition-colors focus:outline-none"
                  >
                    <span>{isExpanded ? 'Hide Courses' : 'View Courses'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <span className="text-[11px] text-muted-text">
                    {cat.courses.length} Courses
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
