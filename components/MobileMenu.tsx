"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import SocialLinks from "@/components/SocialLinks";
import { useSettings } from "@/components/settings";

const links = [
  { href: "/build", label: "Create yours" },
  { href: "#belts", label: "Belts" },
  { href: "#buckles", label: "Buckles" },
  { href: "#straps", label: "Straps" },
  { href: "#fit", label: "The Fit" },
  { href: "#story", label: "Our Story" },
];

/** Hamburger (phones only): morphs into an X and opens a marble drawer with staggered links. */
export default function MobileMenu() {
  const { announcement } = useSettings();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        className={`burger ${open ? "is-open" : ""}`}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-drawer"
        onClick={() => setOpen((o) => !o)}
      >
        <span /><span /><span />
      </button>
      {mounted && createPortal(
      <div id="mobile-drawer" className={`drawer marble ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav>
          {links.map((l, i) => (
            <a key={l.href} href={l.href} tabIndex={open ? 0 : -1} style={{ "--i": i } as React.CSSProperties} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
        <SocialLinks tabIndex={open ? 0 : -1} />
        <p className="drawer-note">{announcement}</p>
      </div>,
      // Rendered on <body>: the header's backdrop blur would otherwise trap a fixed overlay inside the bar
      document.body
      )}
    </>
  );
}
