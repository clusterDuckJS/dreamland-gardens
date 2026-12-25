import { STORE_CONFIG } from '../config/store';

export function BrandLeafIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M16.5 4C10 7.4 6.2 13.4 6.8 19.6c.35 3.3 2 6.1 4.6 7.8 1.2.8 2.8.8 4 0 2.6-1.7 4.2-4.5 4.6-7.8C20.6 13.4 17.8 7.4 16.5 4Z"
        fill="#518432"
        transform="rotate(-18 16 16)"
      />
      <path
        d="M16 7.5v18.5M16 13.5l-4.2 3M16 18l3.8 2.5"
        stroke="#ffffff"
        strokeWidth="1.45"
        strokeLinecap="round"
        transform="rotate(-18 16 16)"
      />
    </svg>
  );
}

export function BrandLogo() {
  return (
    <span className="brand-logo">
      <span>{STORE_CONFIG.wordmarkLeft}</span>
      <BrandLeafIcon className="brand-leaf" />
      <strong>{STORE_CONFIG.wordmarkRight}</strong>
    </span>
  );
}
