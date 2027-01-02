"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BLUR_LIGHT, canOptimize } from "@/lib/images";

/** Buckle photo that turns into the finished belt on hover. Touch screens can't hover, so they get a button. */
export default function BuckleMedia({ name, href, image, onBelt, sizes }: { name: string; href: string; image: string; onBelt: string; sizes: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className={`buckle-media ${on ? "is-on" : ""}`}>
      <Link href={href} className="card-link" aria-label={name}>
        <Image src={image} alt="" fill className="card-photo" sizes={sizes} placeholder="blur" blurDataURL={BLUR_LIGHT} quality={75} unoptimized={!canOptimize(image)} />
        <Image src={onBelt} alt="" fill className="card-photo on-belt" sizes={sizes} quality={75} unoptimized={!canOptimize(onBelt)} />
      </Link>
      <button type="button" className="see-on-belt" aria-pressed={on} onClick={() => setOn((v) => !v)}>{on ? "Show buckle only" : "See it on a belt"}</button>
    </div>
  );
}
