export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <a href={href} className="logo" aria-label="Emerald Belts home">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M7 3h10l4.5 5.5L12 21 2.5 8.5Z" fill="currentColor" />
        <path d="M2.5 8.5h19M7 3l2.2 5.5L12 21l2.8-12.5L17 3M9.2 8.5h5.6" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="0.9" strokeLinejoin="round" />
      </svg>
      <span>EMERALD BELTS</span>
    </a>
  );
}
