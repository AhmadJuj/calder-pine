import Image from "next/image";

/** Banner artwork: a real belt render, gently turning with a slow light sweep (CSS only). */
export default function HeroBelt() {
  return (
    <div className="hero-belt">
      <div className="hero-belt-turn">
        <Image src="/hero-belt.webp" alt="Black textured leather track belt, coiled, with a gloss black buckle and gold clock hands" width={1097} height={679} quality={75} priority sizes="(max-width: 800px) 92vw, 620px" />
        <span className="hero-belt-shine" aria-hidden="true" />
      </div>
    </div>
  );
}
