import localFont from "next/font/local";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, VIEWPORT } from "@/components/site";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geist = localFont({
  variable: "--font-geist-sans",
  src: [
    { path: "../public/fonts/Geist-Regular.ttf", weight: "400" },
    { path: "../public/fonts/Geist-Medium.ttf", weight: "500" },
    { path: "../public/fonts/Geist-SemiBold.ttf", weight: "600" },
  ],
});
const geistMono = localFont({ variable: "--font-geist-mono", src: "../public/fonts/GeistMono-Regular.ttf" });

export const viewport = VIEWPORT;
export const metadata: Metadata = {
  ...pageMetadata(SITE_TITLE, SITE_DESCRIPTION, "/"),
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  // Not for search engines until the client can be downloaded.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-plum focus:px-4 focus:py-2">
          Skip to the page
        </a>
        <SiteHeader />
        <div id="content" className="flex flex-1 flex-col">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
