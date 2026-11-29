export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 4 8 13v17c0 15 10 26 24 30 14-4 24-15 24-30V13L32 4Z" fill="var(--primary)" />
      <path
        d="M32 9 13 16.5V30c0 12 8 21 19 24.5C43 51 51 42 51 30V16.5L32 9Z"
        fill="var(--primary-soft)"
      />
      <g stroke="var(--secondary)" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M22 26v10" />
        <path d="M28 21v20" />
        <path d="M34 24v14" />
      </g>
      <path
        d="m38 33 4 4 8-9"
        stroke="var(--success)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
