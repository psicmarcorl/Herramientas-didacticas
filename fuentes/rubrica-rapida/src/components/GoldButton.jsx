import React from 'react';

export default function GoldButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  icon: Icon,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`tap flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 font-heading text-[15px] font-semibold text-ink shadow-[0_1px_2px_rgba(24,33,58,0.12)] hover:bg-[#EFAE22] disabled:cursor-not-allowed disabled:bg-[#F3DEA8] disabled:text-ink/40 disabled:shadow-none ${className}`}
    >
      {Icon && <Icon className="h-[18px] w-[18px]" strokeWidth={2} />}
      <span className="truncate">{children}</span>
    </button>
  );
}