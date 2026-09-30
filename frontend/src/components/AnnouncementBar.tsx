import React from 'react';

export const AnnouncementBar: React.FC = () => {
  return (
    <div className="w-full bg-brand-forest text-white/95 text-xs py-2 px-4 border-b border-brand-leaf/20">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 font-medium tracking-wide text-center">
        <span className="w-1.5 h-1.5 rounded-full bg-brand-leaf-light flex-shrink-0 animate-pulse"></span>
        <span>
          Empowering College Students • Quality Training Programs &amp; Placement Assistance
        </span>
        <span className="hidden md:inline-block text-white/70 text-[11px] ml-3 pl-3 border-l border-white/20">
          Bridging Education &amp; Employability
        </span>
      </div>
    </div>
  );
};
