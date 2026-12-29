import Image from "next/image";
import Link from "next/link";
import { DISCORD_URL, NOT_OFFICIAL, STATUS_URL } from "@/components/site";

const LINK = "transition-colors hover:text-white";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12 text-sm text-muted md:flex-row md:justify-between lg:px-10">
        <div className="max-w-md">
          <Image src="/mark.svg" alt="" width={40} height={34} unoptimized className="h-9 w-auto" />
          <p className="mt-4 leading-relaxed">
            Koala Client is based on the open-source Horizon project. It is not made, checked or supported by the Horizon team.
          </p>
          <p className="mt-4 text-xs leading-relaxed font-medium text-white/80">{NOT_OFFICIAL}</p>
        </div>
        <nav aria-label="More pages" className="flex flex-wrap gap-x-6 gap-y-3 md:flex-col md:gap-3 md:text-right">
          <Link href="/docs/credits" className={LINK}>
            Credits and licences
          </Link>
          <Link href="/docs/privacy" className={LINK}>
            Privacy
          </Link>
          <Link href="/docs/servers" className={LINK}>
            Server rules
          </Link>
          <a href={DISCORD_URL} className={LINK}>
            Discord
          </a>
          <a href={STATUS_URL} className={LINK}>
            Status
          </a>
        </nav>
      </div>
    </footer>
  );
}
