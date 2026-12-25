import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail } from 'lucide-react';
import { m } from 'framer-motion';

export const FinalCTA: React.FC = () => {
  return (
    <m.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="py-20 lg:py-24 bg-brand-forest text-white relative overflow-hidden"
    >
      {/* Ambient organic shapes */}
      <div className="absolute -top-32 -left-20 w-96 h-96 bg-brand-leaf/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-5xl mx-auto px-6 relative z-10 text-center space-y-6">
        <span className="inline-block px-3.5 py-1.5 rounded-full bg-white/10 text-white text-xs font-bold uppercase tracking-widest border border-white/15">
          Join Aadhira Training &amp; Placement
        </span>

        <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
          Build Skills. Create Opportunities.
        </h2>

        <p className="text-white/80 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          Take the next decisive step in your career journey or empower your college
          institution with industry-aligned training programs and placement assistance.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            to="/application"
            className="inline-flex items-center justify-center px-8 py-3.5 rounded-lg bg-white text-brand-forest font-bold text-sm shadow-md hover:bg-surface-card transition-all group"
          >
            <span>Apply Now</span>
            <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <Link
            to="/contact"
            className="inline-flex items-center justify-center px-8 py-3.5 rounded-lg border border-white/30 text-white hover:bg-white/10 font-semibold text-sm transition-all"
          >
            <Mail className="mr-2 w-4 h-4" />
            <span>Contact Us</span>
          </Link>
        </div>
      </div>
    </m.section>
  );
};
