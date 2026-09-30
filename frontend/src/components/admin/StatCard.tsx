import React from 'react';
import { type LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  className = '',
}) => {
  return (
    <div
      className={`bg-white rounded-xl border border-border-neutral p-5 sm:p-6 shadow-subtle hover:shadow-card transition-all duration-200 flex flex-col justify-between ${className}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-text block mb-1">
            {title}
          </span>
          <div className="font-display font-extrabold text-3xl sm:text-4xl text-on-surface tracking-tight">
            {value}
          </div>
        </div>
        <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral/60 flex items-center justify-center text-brand-forest flex-shrink-0">
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {subtitle && (
        <div className="mt-3 pt-3 border-t border-border-subtle/80 flex items-center text-xs text-muted-text">
          <span>{subtitle}</span>
        </div>
      )}
    </div>
  );
};
