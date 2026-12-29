import type { Metadata, Viewport } from "next";

// The site's address, for link previews. SITE_URL replaces it, for a copy somewhere else.
const ADDRESS = process.env.NODE_ENV === "production" ? "https://koalaclient.net" : "http://localhost:3000";
export const SITE_URL = (process.env.SITE_URL || ADDRESS).replace(/\/+$/, "");
// Forwards to the server's invite: see HOSTING.md. A new invite changes nothing here.
export const DISCORD_URL = "https://discord.koalaclient.net";
export const STATUS_URL = "https://status.koalaclient.net";
export const SITE_NAME = "Koala Client";
export const MC_VERSION = "26.3";
export const SITE_TITLE = "Koala Client: a cosy Minecraft: Java Edition client in Rust";
export const SITE_DESCRIPTION = `A Minecraft: Java Edition ${MC_VERSION} client written in Rust, with the HUD, zoom and themes built in.`;
export const NOT_OFFICIAL = "NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.";

export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, url: path, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const VIEWPORT: Viewport = { themeColor: "#141218", colorScheme: "dark" };
