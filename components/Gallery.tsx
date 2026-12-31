import Image from "next/image";
import { BLUR, unsplash } from "@/lib/images";

// Free-to-use photos from Unsplash (unsplash.com/license)
const items = [
  { id: "1776843370483-4f793bc14739", alt: "Man in a suede jacket wearing a dark leather belt with a brass buckle", cap: "Everyday", sub: "Obsidian Track Belt" },
  { id: "1784832555222-230841ae7b34", alt: "Hands adjusting a brown leather belt", cap: "Adjust in seconds", sub: "¼″ steps, no holes" },
  { id: "1637868796504-32f45a96d5a0", alt: "Shoes, wallet and belt laid out on a dark table", cap: "The full kit", sub: "Gift sets" },
  { id: "1734383524180-3c6f9b21e8e3", alt: "Close-up of a brown leather belt and buckle", cap: "Full-grain detail", sub: "Edged by hand" },
  { id: "1705493655920-20c572928501", alt: "Brown leather belt on a wooden floor", cap: "Made to age well", sub: "Lifetime buckle warranty" },
];

export default function Gallery() {
  return (
    <div className="gallery" role="list">
      {items.map((g, i) => {
        const feature = i === 0;
        return (
          <figure key={g.id} role="listitem" className={`g-item${feature ? " g-feature" : ""}`} data-reveal style={{ "--d": `${i * 80}ms` } as React.CSSProperties}>
            <Image
              src={feature ? unsplash(g.id, 1200, 1500) : unsplash(g.id, 900, 900)}
              alt={g.alt}
              fill
              // Feature tile is ~40% of the grid on desktop; tiles are a carousel card (~80vw) on mobile
              sizes={feature ? "(max-width: 800px) 80vw, (max-width: 1240px) 42vw, 520px" : "(max-width: 800px) 80vw, (max-width: 1240px) 29vw, 360px"}
              placeholder="blur"
              blurDataURL={BLUR}
              quality={72}
            />
            <figcaption>
              <strong>{g.cap}</strong>
              <span>{g.sub}</span>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
