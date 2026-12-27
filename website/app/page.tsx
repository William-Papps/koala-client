import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { MC_VERSION } from "@/components/site";
import { ThemePicker } from "@/components/theme-picker";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

const FEATURES = [
  {
    title: "On your screen",
    text: "Drag each piece where you want it, resize it, or leave it off.",
    items: ["FPS and ping", "Keystrokes and CPS", "Coordinates", "Armour durability", "Potion timers", "Held item", "Clock", "Combo counter"],
  },
  {
    title: "In the fight",
    text: "Small changes that make things easier to see.",
    items: ["Custom crosshair", "Hit colour", "Block outline", "Zoom"],
  },
  {
    title: "Out exploring",
    text: "Some servers don't allow these three, so check their rules first.",
    items: ["Minimap", "Fullbright", "Dynamic lights"],
  },
];

export default function Home() {
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <Image
          src="/media/scene.png"
          alt="A pink koala asleep, hugging a lavender tree"
          width={1480}
          height={1440}
          priority
          sizes="(min-width: 768px) 46rem, 100vw"
          className="breathe pointer-events-none absolute right-0 bottom-0 -z-10 h-[22rem] w-auto max-w-none [mask-image:linear-gradient(transparent,#000_22%)] md:h-full md:[mask-image:none]"
        />
        <div className="mx-auto flex min-h-[44rem] w-full max-w-6xl flex-col px-6 pt-32 pb-[24rem] md:min-h-[min(46rem,100svh)] md:justify-center md:py-28 lg:px-10">
          <h1 className="rise max-w-[11ch] text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">
            Minecraft, but comfy.
          </h1>
          <p className="rise mt-6 max-w-[34ch] text-lg leading-relaxed text-white/75" style={delay(80)}>
            A Minecraft: Java Edition client written in Rust. Your HUD, zoom and themes are already inside.
          </p>
          <div className="rise mt-9 flex flex-wrap items-center gap-3" style={delay(160)}>
            <Link href="/#features" className="inline-flex h-12 items-center rounded-xl bg-sakura px-6 font-medium text-background transition-colors hover:bg-[#f9c2da]">
              See what&apos;s inside
            </Link>
            <Link href="/docs" className="inline-flex h-12 items-center rounded-xl bg-plum-lit px-6 font-medium transition-colors hover:bg-line">
              Read the guide
            </Link>
          </div>
          <p className="rise mt-6 text-sm text-muted" style={delay(240)}>
            For Minecraft {MC_VERSION}. Still being tested, so there&apos;s no download yet.
          </p>
        </div>
      </section>

      <section id="features" className="scroll-mt-16 bg-plum">
        <div className="mx-auto w-full max-w-6xl px-6 py-20 lg:px-10 lg:py-28">
          <h2 className="text-[clamp(2rem,4vw,3rem)] text-balance leading-[1.08] font-semibold tracking-[-0.03em]">Everything starts switched off</h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-white/75">Turn on the parts you like. There are no mods to install and nothing you didn&apos;t ask for on your screen.</p>
          <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
            {FEATURES.map((group) => (
              <div key={group.title}>
                <h3 className="text-xl font-semibold tracking-[-0.01em] text-sakura">{group.title}</h3>
                <p className="mt-2 leading-relaxed text-white/75">{group.text}</p>
                <ul className="mt-5 divide-y divide-line border-t border-line">
                  {group.items.map((item) => (
                    <li key={item} className="py-2.5">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="themes" className="scroll-mt-16">
        <div className="mx-auto w-full max-w-6xl px-6 py-20 lg:px-10 lg:py-28">
          <h2 className="text-[clamp(2rem,4vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em]">Pick your koala</h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-white/75">Six themes change the menus, the buttons and the HUD together.</p>
          <ThemePicker />
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-20 md:grid-cols-2 lg:px-10 lg:py-24">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">How fast is it?</h2>
            <p className="mt-3 max-w-[48ch] leading-relaxed text-white/75">
              We don&apos;t know yet. FPS and memory numbers will go here once they&apos;ve been measured on a real PC, next to Minecraft with Sodium.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">Can I use it on my server?</h2>
            <p className="mt-3 max-w-[48ch] leading-relaxed text-white/75">
              Ask first. It isn&apos;t the normal game, and each server decides which clients it allows.{" "}
              <Link href="/docs/servers" className="text-sakura underline decoration-sakura/40 underline-offset-4 hover:decoration-sakura">
                What to ask the staff
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
