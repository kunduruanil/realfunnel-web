export function Mark({ className = "h-8 w-auto", middle = "#0b2b5b" }: { className?: string; middle?: string }) {
  return (
    <svg viewBox="0 0 268 216" className={className} aria-hidden="true">
      <path d="M0 0h268l-28 61H28z" fill="#2563eb" />
      <path d="M37 78h194l-28 61H65z" fill={middle} />
      <path d="M73 155h122l-16 61H89z" fill="#10b981" />
    </svg>
  );
}

export function Logo({ onNavy = false }: { onNavy?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Mark className="h-7 w-auto" middle={onNavy ? "#e0f2fe" : "#0b2b5b"} />
      <span className={`font-display text-[1.35rem] font-extrabold tracking-[-0.035em] ${onNavy ? "text-white" : "text-navy"}`}>RealFunnel</span>
    </span>
  );
}
