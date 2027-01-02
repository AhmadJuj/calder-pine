"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BLUR_LIGHT, canOptimize } from "@/lib/images";

/** Photo that turns into a second one on hover: a buckle on its belt, or a strap's grain. Touch screens can't hover, so they get a button. */
export default function BuckleMedia({ name, href, image, onBelt, sizes, labels = ["See it on a belt", "Show buckle only"] }: { name: string; href: string; image: string; onBelt: string; sizes: string; labels?: [string, string] }) {
  const [on, setOn] = useState(false);
  return (
    <div className={`buckle-media ${on ? "is-on" : ""}`}>
      <Link href={href} className="card-link" aria-label={name}>
        <Image src={image} alt="" fill className="card-photo" sizes={sizes} placeholder="blur" blurDataURL={BLUR_LIGHT} quality={75} unoptimized={!canOptimize(image)} />
        <Image src={onBelt} alt="" fill className="card-photo on-belt" sizes={sizes} quality={75} unoptimized={!canOptimize(onBelt)} />
      </Link>
      <button type="button" className="see-on-belt" aria-pressed={on} onClick={() => setOn((v) => !v)}>{on ? labels[1] : labels[0]}</button>
    </div>
  );
}
