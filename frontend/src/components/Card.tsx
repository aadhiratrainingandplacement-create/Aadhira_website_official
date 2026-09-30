import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  bg?: 'white' | 'subtle' | 'card' | 'leaf';
  padding?: 'sm' | 'md' | 'lg' | 'none';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hoverEffect = true,
  bg = 'white',
  padding = 'lg',
}) => {
  const bgStyles = {
    white: 'bg-white',
    subtle: 'bg-surface-subtle',
    card: 'bg-surface-card',
    leaf: 'bg-surface-leaf',
  };

  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-6 sm:p-8',
  };

  const hoverStyles = hoverEffect
    ? 'hover:shadow-hover transition-all duration-300'
    : '';

  return (
    <div
      className={`rounded-xl border border-border-neutral shadow-subtle ${bgStyles[bg]} ${paddingStyles[padding]} ${hoverStyles} ${className}`}
    >
      {children}
    </div>
  );
};
