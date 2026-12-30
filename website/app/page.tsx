import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DISCORD_URL, MC_VERSION } from "@/components/site";
import { ThemePicker } from "@/components/theme-picker";
import { installer } from "@/lib/release";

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
  const setup = installer();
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
            <Link href={setup ? "/download" : "/#features"} className="inline-flex h-12 items-center rounded-xl bg-sakura px-6 font-medium text-background transition-colors hover:bg-[#f9c2da]">
              {setup ? "Download the beta" : "See what's inside"}
            </Link>
            <Link href="/docs" className="inline-flex h-12 items-center rounded-xl bg-plum-lit px-6 font-medium transition-colors hover:bg-line">
              Read the guide
            </Link>
          </div>
          <p className="rise mt-6 text-sm text-muted" style={delay(240)}>
            {setup ? `${setup.name} for Windows 11 and Minecraft ${MC_VERSION}. Early, free, and not finished.` : `For Minecraft ${MC_VERSION}. Still being tested, so there's no download yet.`}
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

      {setup && (
        <section id="koala-buddy" className="scroll-mt-16">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2 lg:gap-16 lg:px-10 lg:py-28">
            <Image src="/media/koala-buddy.webp" alt="Koala Buddy: a baby koala with a leaf on its head, waving from a player's shoulder" width={1000} height={1000} unoptimized className="h-auto w-full rounded-3xl" />
            <div>
              <h2 className="text-[clamp(2rem,4vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance">Beta players get a Koala Buddy</h2>
              <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-white/75">
                A baby koala that rides on your back, looks over your shoulder, waves now and then and falls asleep when you stand still. Other Koala Client players see it too. It only looks nice: it changes nothing about how you play.
              </p>
              <ol className="mt-6 max-w-[46ch] space-y-3 text-white/85">
                <li>1. Install the beta and sign in.</li>
                <li>2. Copy your claim code from the launcher&apos;s Wardrobe.</li>
                <li>
                  3. Press <strong className="font-medium">Claim Koala Buddy</strong> in #beta-rewards on Discord.
                </li>
              </ol>
              <a href={DISCORD_URL} className="mt-8 inline-flex h-12 items-center rounded-xl bg-plum-lit px-6 font-medium transition-colors hover:bg-line">
                Join the Discord
              </a>
              <p className="mt-5 max-w-[52ch] text-sm leading-relaxed text-muted">
                The first testers can claim theirs now. The claim channel opens for everyone once they have confirmed that the beta installs well. Free during the beta, one for each Minecraft account and each Discord account, handed out by a person, so it can take a while. It stays yours after a reinstall. It will be sold in the store later; only getting it free is limited to the beta.
              </p>
            </div>
          </div>
        </section>
      )}

      <section id="themes" className="scroll-mt-16 border-t border-line">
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
              Smooth frames are what we work on most, but we&apos;ve measured it on one PC only, and yours will be different. That&apos;s why there are no big numbers here. Try it, and tell us how it runs on your hardware.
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
