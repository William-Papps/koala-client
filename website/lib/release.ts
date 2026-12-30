import { readFileSync } from "node:fs";
import { join } from "node:path";

/** What downloads.koalaclient.net gives out: ../downloads/release.json, read when the site is built. */
type Release = { version: string; tag: string; date: string; setup: string | null; files: Record<string, { size: number; sha256: string }> };

export type Installer = { version: string; name: string; date: string; day: string; file: string; url: string; size: string; bytes: number; sha256: string };

/** The installer to download; null before there is one. */
export function installer(): Installer | null {
  const release = JSON.parse(readFileSync(join(process.cwd(), "../downloads/release.json"), "utf8")) as Release;
  const file = release.setup ? release.files[release.setup] : undefined;
  if (!release.setup || !file) return null;
  const [number, beta] = release.version.split("-beta.");
  return {
    version: release.version,
    name: beta ? `Beta ${number}${beta === "1" ? "" : `, update ${beta}`}` : number,
    date: release.date,
    day: new Date(release.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    file: release.setup,
    url: `https://downloads.koalaclient.net/${release.setup}`,
    size: `${(file.size / 1e6).toFixed(1)} MB`,
    bytes: file.size,
    sha256: file.sha256,
  };
}
