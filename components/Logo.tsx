/** Header logo: the octagonal emerald from the brand logo, with the name in the brand's headline font. */
export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <a href={href} className="logo" aria-label="Emerald Belts home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/gem.svg" alt="" width={26} height={29} />
      <span>Emerald Belts</span>
    </a>
  );
}
