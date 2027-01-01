import { SOCIALS } from "@/lib/social";

const icons = {
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.2" cy="6.8" r=".7" fill="currentColor" />
    </g>
  ),
  tiktok: <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M13.5 3v12.2a3.8 3.8 0 1 1-3.8-3.8M13.5 3c.3 2.8 2.200 4.700 5 5" />,
  facebook: <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M16.500 3H14.500A4 4 0 0 0 10.500 7v14M7 12h8" />,
};

/** Row of social icons with names; each opens in a new tab. */
export default function SocialLinks({ tabIndex }: { tabIndex?: number }) {
  return (
    <div className="socials">
      {SOCIALS.map((s) => (
        <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{icons[s.icon]}</svg>
          {s.name}
        </a>
      ))}
    </div>
  );
}
