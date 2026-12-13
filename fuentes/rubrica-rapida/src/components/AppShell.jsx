import React from 'react';

export default function AppShell({ children, bottomBar, className = '' }) {
  return (
    <div className="min-h-screen w-full bg-canvas font-body text-ink">
      <div
        className={`mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-canvas ${
          bottomBar ? 'pb-32' : 'pb-8'
        } ${className}`}
      >
        {children}
      </div>
      {bottomBar}
    </div>
  );
}