import Link from "next/link";
import type { Doc } from "@/components/docs-data";
import { DocsProse, DocsToc } from "@/components/docs-page-tools";
import { ChevronDownIcon } from "@/components/icons";

function PagerLink({ doc, rel }: { doc: Doc | null; rel: "prev" | "next" }) {
  if (!doc) return <span className="hidden sm:block" />;
  return (
    <Link
      href={doc.path}
      prefetch
      rel={rel}
      className={`group block rounded-2xl bg-white/[0.04] px-5 py-4 transition-colors hover:bg-white/[0.07] ${rel === "next" ? "sm:text-right" : ""}`}
    >
      <span className="block text-[13px] text-white/45">{rel === "next" ? "Next" : "Previous"}</span>
      <span className="mt-1 block text-[16px] font-medium text-white group-hover:text-[#f9cce0]">{doc.title}</span>
    </Link>
  );
}

export function DocView({ doc, prev, next }: { doc: Doc; prev: Doc | null; next: Doc | null }) {
  const toc = doc.headings.filter((h) => h.level === 2);
  const showToc = toc.length >= 3;
  return (
    <div className={showToc ? "xl:grid xl:grid-cols-[minmax(0,1fr)_11rem] xl:gap-10" : ""}>
      <article id="main" className="min-w-0 max-w-[44rem]">
        <p className="text-sm text-muted">{doc.group}</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em]">{doc.title}</h1>
        <p className="docs-lede mt-4 text-lg leading-relaxed text-pretty text-white/75" dangerouslySetInnerHTML={{ __html: doc.lede }} />

        {showToc && (
          <details className="group mt-6 rounded-xl bg-plum xl:hidden">
            <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium text-white/80 [&::-webkit-details-marker]:hidden">
              On this page
              <ChevronDownIcon className="size-4 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="px-4 pb-3">
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="block py-1.5 text-sm text-muted hover:text-white">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-10">
          <DocsProse html={doc.html} />
        </div>

        <nav aria-label="Next and previous pages" className="mt-16 grid gap-3 sm:grid-cols-2">
          <PagerLink doc={prev} rel="prev" />
          <PagerLink doc={next} rel="next" />
        </nav>
      </article>

      {showToc && (
        <div className="hidden xl:block">
          <DocsToc headings={toc} className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto" />
        </div>
      )}
    </div>
  );
}
