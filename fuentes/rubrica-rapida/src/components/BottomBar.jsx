import React from 'react';

export default function BottomBar({ children, className = '' }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-md">
      <div
        className={`mx-auto w-full max-w-[430px] px-4 pt-3 ${className}`}
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {children}
      </div>
    </div>
  );
}