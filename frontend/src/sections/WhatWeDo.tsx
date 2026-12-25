import React from 'react';
import { Link } from 'react-router-dom';
import {
  Code,
  Brain,
  MessageSquare,
  TrendingUp,
  Briefcase,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import { m, type Variants } from 'framer-motion';
import { PRIMARY_SERVICES } from '../data/services';
import { SectionHeader } from '../components/SectionHeader';

const iconMap: Record<string, React.ReactNode> = {
  Code: <Code className="w-6 h-6" />,
  Brain: <Brain className="w-6 h-6" />,
  MessageSquare: <MessageSquare className="w-6 h-6" />,
  TrendingUp: <TrendingUp className="w-6 h-6" />,
  Briefcase: <Briefcase className="w-6 h-6" />,
  Wrench: <Wrench className="w-6 h-6" />,
};

const sectionVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
};

export const WhatWeDo: React.FC = () => {
  return (
    <m.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={sectionVariants}
      className="py-20 bg-surface-subtle border-y border-border-subtle"
      id="what-we-do"
    >
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader
          badge="OUR CORE SERVICES"
          badgeType="line"
          title="What We Do"
          description="Quality training programs, skill development, and placement assistance designed to bridge the gap between college education and career readiness."
          rightElement={
            <span className="text-xs font-semibold text-brand-forest px-3.5 py-1.5 bg-white rounded-full border border-border-neutral shadow-sm">
              Comprehensive Student &amp; College Enablement
            </span>
          }
        />

        {/* 6 Core Service Cards (3-Col Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PRIMARY_SERVICES.map((service) => (
            <m.div
              key={service.id}
              variants={cardVariants}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="p-8 rounded-xl bg-white border border-border-neutral shadow-subtle hover:shadow-hover transition-shadow duration-300 flex flex-col justify-between group"
            >
              <div>
                <div className="w-12 h-12 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest mb-6 group-hover:bg-brand-dark group-hover:text-white transition-colors duration-200">
                  {iconMap[service.iconName] || <Code className="w-6 h-6" />}
                </div>

                <h3 className="text-lg font-bold text-on-surface mb-2.5 font-display">
                  {service.title}
                </h3>

                <p className="text-sm text-muted-text leading-relaxed">
                  {service.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-border-neutral flex items-center justify-between text-xs font-bold text-brand-forest">
                <span>{service.tag}</span>
                <Link
                  to={service.linkHref}
                  className="inline-flex items-center gap-1 hover:underline group-hover:translate-x-0.5 transition-transform"
                >
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </m.div>
          ))}
        </div>
      </div>
    </m.section>
  );
};
