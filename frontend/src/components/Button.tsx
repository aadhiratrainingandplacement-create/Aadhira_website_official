import React from 'react';
import { Link } from 'react-router-dom';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'white';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  to?: string;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  href,
  to,
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  children,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold tracking-wide transition-all rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed';

  const variantStyles = {
    primary:
      'bg-brand-dark hover:bg-brand-darker text-white shadow-sm hover:shadow-md focus:ring-brand-leaf',
    secondary:
      'bg-brand-forest hover:bg-brand-dark text-white shadow-sm hover:shadow-md focus:ring-brand-leaf',
    outline:
      'border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface shadow-sm focus:ring-brand-forest',
    ghost:
      'bg-transparent hover:bg-surface-card text-on-surface focus:ring-brand-forest',
    white:
      'bg-white text-brand-forest hover:bg-surface-card shadow-md font-bold focus:ring-white',
  };

  const sizeStyles = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-8 py-3.5 text-sm sm:text-base',
  };

  const combinedStyles = `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`;

  const content = (
    <>
      {isLoading ? (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v8z"
          ></path>
        </svg>
      ) : (
        leftIcon && <span className="mr-2 inline-flex items-center">{leftIcon}</span>
      )}
      <span>{children}</span>
      {rightIcon && !isLoading && (
        <span className="ml-2 inline-flex items-center transition-transform group-hover:translate-x-0.5">
          {rightIcon}
        </span>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={`group ${combinedStyles}`}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={`group ${combinedStyles}`}>
        {content}
      </a>
    );
  }

  return (
    <button
      className={`group ${combinedStyles}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {content}
    </button>
  );
};
