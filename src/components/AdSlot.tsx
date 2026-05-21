interface AdSlotProps {
  variant?: 'horizontal' | 'sidebar';
  label?: string;
  className?: string;
}

export function AdSlot({ variant = 'horizontal', label = 'Advertisement', className = '' }: AdSlotProps) {
  const isSide = variant === 'sidebar';
  return (
    <aside
      role="complementary"
      aria-label={label}
      className={`ad-slot ${isSide ? 'side' : ''} ${className}`}
    >
      <span>{label}</span>
    </aside>
  );
}
