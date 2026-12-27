import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { inline, markdown, plainText, type DocHeading } from "@/components/docs-markdown";

const CONTENT = join(process.cwd(), "content", "docs");

export type DocGroup = { group: string; pages: string[] };
export type Doc = {
  slug: string;
  path: string;
  group: string;
  title: string;
  lede: string;
  description: string;
  html: string;
  headings: DocHeading[];
};
export type DocIndexEntry = { path: string; title: string; group: string; lede: string; headings: { id: string; text: string }[] };

export const docPath = (slug: string) => (slug === "index" ? "/docs" : `/docs/${slug}`);

export async function getDocsNav(): Promise<DocGroup[]> {
  return JSON.parse(await readFile(join(CONTENT, "nav.json"), "utf8"));
}

// Each page: a title, a first paragraph, then the body.
export const getDocs = cache(async (): Promise<Doc[]> => {
  const nav = await getDocsNav();
  return Promise.all(
    nav.flatMap(({ group, pages }) =>
      pages.map(async (slug): Promise<Doc> => {
        const text = (await readFile(join(CONTENT, `${slug}.md`), "utf8")).replace(/\r\n?/g, "\n");
        const m = text.match(/^# (.+)\n\n((?:[^\n]+\n)+)\n?/);
        if (!m) throw new Error(`content/docs/${slug}.md needs a title and a first paragraph`);
        const lede = m[2].trim().replace(/\n/g, " ");
        const headings: DocHeading[] = [];
        const html = markdown(text.slice(m[0].length), headings);
        return { slug, path: docPath(slug), group, title: m[1].trim(), lede: inline(lede), description: plainText(lede), html, headings };
      }),
    ),
  );
});

export async function getDoc(slug: string) {
  const docs = await getDocs();
  const i = docs.findIndex((d) => d.slug === slug);
  if (i < 0) return null;
  return { doc: docs[i], prev: docs[i - 1] ?? null, next: docs[i + 1] ?? null };
}

export function searchIndex(docs: Doc[]): DocIndexEntry[] {
  return docs.map((d) => ({
    path: d.path,
    title: d.title,
    group: d.group,
    lede: d.description,
    headings: d.headings.map((h) => ({ id: h.id, text: h.text })),
  }));
}

export type DocSection = { href: string; page: string; heading: string; text: string };

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

function htmlToText(html: string) {
  return html
    .replace(/<button[^>]*>[\s\S]*?<\/button>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
}

export function sectionIndex(docs: Doc[]): DocSection[] {
  const out: DocSection[] = [];
  for (const doc of docs) {
    const parts = doc.html.split(/(?=<h[23] id=")/);
    for (const part of parts) {
      const id = part.match(/^<h[23] id="([^"]+)">([\s\S]*?)<\/h[23]>/);
      const heading = id ? htmlToText(id[2]) : doc.title;
      const text = htmlToText(id ? part.slice(id[0].length) : `${doc.lede} ${part}`);
      if (text) out.push({ href: id ? `${doc.path}#${id[1]}` : doc.path, page: doc.title, heading, text });
    }
  }
  return out;
}
