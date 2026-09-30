import React from 'react';
import { Check } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  stepTitles: string[];
  onStepClick?: (stepIndex: number) => void;
}

export const StepIndicator: React.FC<StepIndicatorProps> = ({
  currentStep,
  totalSteps: _totalSteps,
  stepTitles,
  onStepClick,
}) => {
  return (
    <div className="bg-surface-subtle px-4 sm:px-6 py-4 border-b border-border-neutral overflow-x-auto">
      <div className="flex items-center justify-between min-w-[580px] text-xs font-semibold">
        {stepTitles.map((title, index) => {
          const stepNumber = index + 1;
          const isCompleted = currentStep > stepNumber;
          const isCurrent = currentStep === stepNumber;

          return (
            <button
              key={title}
              type="button"
              disabled={!onStepClick || stepNumber > currentStep}
              onClick={() => onStepClick && onStepClick(stepNumber)}
              className={`flex items-center gap-1.5 transition-colors text-left ${
                isCurrent
                  ? 'text-brand-forest font-bold'
                  : isCompleted
                  ? 'text-on-surface hover:text-brand-forest cursor-pointer'
                  : 'text-muted-text/70 cursor-not-allowed'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
                  isCurrent
                    ? 'bg-brand-forest text-white ring-2 ring-brand-forest/20'
                    : isCompleted
                    ? 'bg-brand-leaf text-white'
                    : 'bg-border-neutral text-on-surface'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : stepNumber}
              </span>
              <span>{title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
