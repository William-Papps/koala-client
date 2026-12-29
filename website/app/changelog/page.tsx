import { pageMetadata } from "@/components/site";

export const metadata = pageMetadata("Change log · Koala Client", "Every change to Koala Client, newest first.", "/changelog");

const REPO = "William-Papps/koala-client";

type Commit = { sha: string; html_url: string; commit: { message: string; author: { date: string } } };
type Release = { id: number; html_url: string; name: string | null; tag_name: string; body: string | null; published_at: string };

// Read from GitHub and kept for five minutes. The public site has no server: it is built again on each push,
// and that build stops if GitHub doesn't answer, so the page before it stays online.
async function github<T>(path: string): Promise<T[] | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
      },
      next: { revalidate: 300 },
    });
    return res.ok ? ((await res.json()) as T[]) : null;
  } catch {
    return null;
  }
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function ChangelogPage() {
  const [commits, releases] = await Promise.all([github<Commit>("commits?per_page=100"), github<Release>("releases?per_page=10")]);
  if (process.env.STATIC_SITE === "1" && !(commits && releases)) throw new Error("GitHub did not answer, so the change log can't be built");

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 pt-32 pb-24">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]">Change log</h1>
      <p className="mt-5 text-lg leading-relaxed text-white/75">Every change to Koala Client, newest first.</p>

      {releases && releases.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Announcements</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {releases.map((release) => (
              <li key={release.id} className="py-4">
                <a href={release.html_url} className="font-medium hover:underline">
                  {release.name || release.tag_name}
                </a>
                <p className="text-sm text-muted">{day(release.published_at)}</p>
                {release.body && <p className="mt-2 whitespace-pre-line text-white/80">{release.body}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-lg font-semibold">All changes</h2>
        {commits ? (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {commits.map((c) => (
              <li key={c.sha} className="py-4">
                <a href={c.html_url} className="hover:underline">
                  {c.commit.message.split("\n")[0]}
                </a>
                <p className="text-sm text-muted">{day(c.commit.author.date)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-white/75">The change log can&apos;t be loaded right now. Try again in a few minutes.</p>
        )}
      </section>
    </main>
  );
}
