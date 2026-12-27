import { notFound } from "next/navigation";
import { DocView } from "@/components/doc-view";
import { getDoc } from "@/components/docs-data";
import { pageMetadata } from "@/components/site";

export async function generateMetadata() {
  const found = await getDoc("index");
  return found ? pageMetadata("Guide · Koala Client", found.doc.description, "/docs") : {};
}

export default async function DocsIndexPage() {
  const found = await getDoc("index");
  if (!found) notFound();
  return <DocView {...found} />;
}
