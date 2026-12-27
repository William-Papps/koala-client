import Image from "next/image";
import Link from "next/link";
import { MC_VERSION, pageMetadata } from "@/components/site";

export const metadata = pageMetadata("Download · Koala Client", "Koala Client is still being tested and can't be downloaded yet.", "/download");

export default function DownloadPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pt-32 pb-24 md:grid-cols-[minmax(0,1fr)_18rem] lg:px-10">
      <div>
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]">Not ready to download yet</h1>
        <p className="mt-5 max-w-[50ch] text-lg leading-relaxed text-white/75">Koala Client is still being tested. When it&apos;s ready, the Windows download will be on this page and nowhere else.</p>
        <h2 className="mt-10 text-lg font-semibold">What you&apos;ll need</h2>
        <ul className="mt-3 max-w-[50ch] divide-y divide-line border-y border-line text-white/80">
          <li className="py-3">Your own copy of Minecraft: Java Edition</li>
          <li className="py-3">A 64-bit Windows 11 PC</li>
          <li className="py-3">A server that accepts Minecraft {MC_VERSION}</li>
        </ul>
        <Link href="/docs" className="mt-9 inline-flex h-12 items-center rounded-xl bg-plum-lit px-6 font-medium transition-colors hover:bg-line">
          Read the guide
        </Link>
      </div>
      <Image src="/mascot-asleep.svg" alt="A sleeping koala" width={288} height={410} unoptimized className="mx-auto h-auto w-52 md:w-72" />
    </main>
  );
}
