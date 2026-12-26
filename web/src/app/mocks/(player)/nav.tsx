"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { controlStyle } from "@/canvas/control-style";

/** Back to all the mocks or the canvas, or on to another path. Only on screens wider than a phone, where there's room. */
export function Nav({ links }: { links: { href: string; title: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Mocks" className="fixed top-3 left-4 z-30 hidden font-mono text-xs sm:flex">
      <Link href="/mocks" className={controlStyle}>
        ← All mocks
      </Link>
      <Link href="/mocks/canvas" className={controlStyle}>
        Canvas
      </Link>
      <span aria-hidden className="mx-2 my-3 w-px bg-white/30" />
      {links.map(({ href, title }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === pathname ? "page" : undefined}
          className={`${controlStyle} text-silver aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:underline-offset-4`}
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}
