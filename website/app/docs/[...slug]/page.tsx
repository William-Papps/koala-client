import { notFound } from "next/navigation";
import { DocView } from "@/components/doc-view";
import { getDoc, getDocsNav } from "@/components/docs-data";
import { pageMetadata } from "@/components/site";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const nav = await getDocsNav();
  return nav.flatMap((g) => g.pages.filter((slug) => slug !== "index").map((slug) => ({ slug: [slug] })));
}

export async function generateMetadata({ params }: Props) {
  const found = await getDoc((await params).slug.join("/"));
  return found ? pageMetadata(`${found.doc.title} · Koala Client`, found.doc.description, found.doc.path) : {};
}

export default async function DocPage({ params }: Props) {
  const found = await getDoc((await params).slug.join("/"));
  if (!found) notFound();
  return <DocView {...found} />;
}
