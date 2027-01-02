"use client";
import Image from "next/image";
import { useState } from "react";
import { canOptimize } from "@/lib/images";

export type Shot = { image: string; label: string };

/** Main product photo with thumbnails (only when there is more than one). */
export default function ProductGallery({ shots }: { shots: Shot[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="p-gallery">
      <div className="b-stage">
        {shots.map((s, i) => (
          <Image key={s.image} src={s.image} alt={i === at ? s.label : ""} aria-hidden={i !== at} fill priority={i === 0} sizes="(max-width: 900px) 94vw, 680px" quality={75} className={i === at ? "is-shown" : ""} unoptimized={!canOptimize(s.image)} />
        ))}
      </div>
      {shots.length > 1 && (
        <div className="p-thumbs">
          {shots.map((s, i) => (
            <button key={s.image} type="button" className={i === at ? "is-on" : ""} aria-pressed={i === at} onClick={() => setAt(i)}>
              <Image src={s.image} alt="" width={120} height={90} sizes="120px" quality={75} unoptimized={!canOptimize(s.image)} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
