import type { ReactNode } from "react";
import { getDocs, getDocsNav, searchIndex } from "@/components/docs-data";
import { DocsNav } from "@/components/docs-nav";

export default async function DocsLayout({ children }: { children: ReactNode }) {
  const [nav, docs] = await Promise.all([getDocsNav(), getDocs()]);
  const groups = nav.map(({ group }) => ({ group, items: docs.filter((d) => d.group === group).map((d) => ({ path: d.path, title: d.title })) }));
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 pt-28 pb-24 lg:px-10 lg:pt-32">
      <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        <DocsNav groups={groups} index={searchIndex(docs)} />
        <div className="mt-8 min-w-0 lg:mt-0">{children}</div>
      </div>
    </main>
  );
}
