import React from 'react';

interface SectionHeaderProps {
  badge?: string;
  badgeType?: 'pill' | 'line';
  title: string;
  highlightText?: string;
  description?: string;
  align?: 'left' | 'center';
  rightElement?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  badge,
  badgeType = 'pill',
  title,
  highlightText,
  description,
  align = 'left',
  rightElement,
  className = '',
}) => {
  const isCentered = align === 'center';

  return (
    <div
      className={`flex flex-col ${
        rightElement && !isCentered ? 'md:flex-row md:items-end justify-between' : ''
      } mb-12 lg:mb-14 gap-6 ${isCentered ? 'text-center max-w-3xl mx-auto' : ''} ${className}`}
    >
      <div className={isCentered ? 'w-full' : 'max-w-2xl'}>
        {badge && (
          <div
            className={`inline-flex items-center gap-2 mb-3 ${
              isCentered ? 'justify-center' : ''
            }`}
          >
            {badgeType === 'line' ? (
              <span className="h-0.5 w-6 bg-brand-forest"></span>
            ) : (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-leaf border border-border-neutral">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-leaf"></span>
                <span className="text-xs font-bold tracking-widest text-brand-forest uppercase">
                  {badge}
                </span>
              </div>
            )}
            {badgeType === 'line' && (
              <span className="text-xs font-bold tracking-widest text-brand-forest uppercase">
                {badge}
              </span>
            )}
          </div>
        )}

        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
          {title}{' '}
          {highlightText && <span className="text-brand-forest">{highlightText}</span>}
        </h2>

        {description && (
          <p className="text-sm sm:text-base text-muted-text mt-3 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {rightElement && !isCentered && (
        <div className="hidden md:block flex-shrink-0">{rightElement}</div>
      )}
    </div>
  );
};
