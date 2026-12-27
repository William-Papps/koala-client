"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MenuIcon, XIcon } from "@/components/icons";

const NAV = [
  { name: "Features", href: "/#features" },
  { name: "Themes", href: "/#themes" },
  { name: "Guide", href: "/docs" },
  { name: "Change log", href: "/changelog" },
];

export function SiteHeader() {
  const pathname = usePathname();
  // The page the menu was opened on: going to another one closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-10 px-6 lg:px-10">
        <Link href="/" onClick={close} aria-label="Koala Client, home">
          <Image src="/logo.svg" alt="" width={174} height={28} unoptimized priority className="h-7 w-auto" />
        </Link>
        <nav aria-label="Main" className="hidden gap-7 text-sm text-white/75 md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname.startsWith(item.href) ? "page" : undefined} className="transition-colors hover:text-white aria-[current]:text-white">
              {item.name}
            </Link>
          ))}
        </nav>
        <Link href="/download" className="ml-auto inline-flex h-9 items-center rounded-lg bg-plum-lit px-4 text-sm font-medium transition-colors hover:bg-line">
          Download
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close the menu" : "Open the menu"}
          onClick={() => setOpenOn(open ? null : pathname)}
          className="-ml-7 inline-flex size-9 items-center justify-center rounded-lg bg-plum-lit md:hidden"
        >
          {open ? <XIcon className="size-[18px]" /> : <MenuIcon className="size-[18px]" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="px-6 pb-6 md:hidden">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={close} className="flex h-12 items-center text-[17px] text-white/85">
              {item.name}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
