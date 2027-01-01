import Image from "next/image";
import Link from "next/link";
import { DISCORD_URL, MC_VERSION, pageMetadata } from "@/components/site";
import { installer } from "@/lib/release";

export const metadata = pageMetadata("Download the beta · Koala Client", "Koala Client for Windows 11: the installer, how to install it, and what to do when something goes wrong.", "/download");

const LINK = "text-sakura underline decoration-sakura/40 underline-offset-4 hover:decoration-sakura";
const H2 = "text-2xl font-semibold tracking-[-0.02em]";
const CODE = "rounded bg-plum-lit px-1.5 py-0.5 font-mono text-[0.9em]";

const STEPS = [
  { title: "Start the installer", text: "Choose the folder and whether you want a desktop shortcut. It installs for your Windows account only and doesn't ask for an administrator." },
  { title: "Sign in with Microsoft", text: "Use the account that owns Minecraft: Java Edition. You sign in on Microsoft's own page. Koala Client never sees your password." },
  { title: "Press Get Minecraft", text: "The launcher gets the game's own files from Mojang, about 800 MB, once. If it stops, it goes on from there next time." },
  { title: "Play", text: "Your worlds and settings are kept in a folder of their own, apart from the normal game's." },
];

const TROUBLE = [
  { title: "The download was damaged", text: "The installer checks itself first and changes nothing if a part is missing. Download it again from this page." },
  { title: "The installer fails or closes", text: "Nothing of an earlier version is lost. Choose Show the log, or look for it as described under Reporting a bug, and send it to us." },
  { title: "“Koala Client is still running”", text: "Close the game, then start the installer again. It never closes a game for you." },
  { title: "Sign-in says the account doesn't own Minecraft", text: "Check that you used the Microsoft account you bought Java Edition with. If Minecraft is new on it, start the official launcher once and choose a player name." },
  { title: "The game doesn't open, or closes by itself", text: "Update your graphics driver first. If it still happens, tell us on Discord and attach the report described under Reporting a bug." },
  { title: "Removing it", text: "Windows Settings, Apps, Koala Client, Uninstall. Your worlds and settings stay unless you choose to remove them too." },
];

export default function DownloadPage() {
  const setup = installer();
  if (!setup)
    return (
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pt-32 pb-24 md:grid-cols-[minmax(0,1fr)_20rem] lg:px-10">
        <div>
          <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]">Not ready to download yet</h1>
          <p className="mt-5 max-w-[50ch] text-lg leading-relaxed text-white/75">Koala Client is still being tested. When it&apos;s ready, the Windows download will be on this page and nowhere else.</p>
        </div>
        <Image src="/media/front.webp" alt="A player with Koala Buddy, a baby koala with a leaf on its head, waving from their shoulder" width={1480} height={1440} sizes="20rem" className="mx-auto h-auto w-52 md:w-80" />
      </main>
    );

  const facts = [
    ["Version", `${setup.name} (${setup.version})`],
    ["Released", setup.day],
    ["File", setup.file],
    ["Size", `${setup.size} (${setup.bytes.toLocaleString("en-GB")} bytes)`],
    ["For", `Windows 11, 64-bit. Minecraft ${MC_VERSION}`],
  ];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 pt-32 pb-24 lg:px-10">
      <div className="grid items-center gap-12 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]">Download the beta</h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-white/75">
            This is an early version. You will run into bugs, so keep a copy of worlds you care about. You need your own copy of Minecraft: Java Edition.
          </p>
          <a href={setup.url} className="mt-8 inline-flex h-14 items-center gap-3 rounded-xl bg-sakura px-7 text-lg font-medium text-background transition-colors hover:bg-[#f9c2da]">
            Download for Windows <span className="text-base font-normal opacity-75">{setup.size}</span>
          </a>
        </div>
        <Image src="/media/front.webp" alt="A player with Koala Buddy, a baby koala with a leaf on its head, waving from their shoulder" width={1480} height={1440} sizes="20rem" className="mx-auto hidden h-auto w-full md:block" />
      </div>

      <dl className="mt-12 divide-y divide-line border-y border-line">
        {facts.map(([name, value]) => (
          <div key={name} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">{name}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
        <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted">SHA-256</dt>
          <dd className="font-mono text-sm break-all">{setup.sha256}</dd>
        </div>
      </dl>

      <section className="mt-16">
        <h2 className={H2}>How to install it</h2>
        <ol className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-plum-lit font-medium text-sakura">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-white/75">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="windows-warning" className="mt-16 scroll-mt-24 rounded-2xl bg-plum p-6 md:p-8">
        <h2 className={H2}>Windows will warn you about this file</h2>
        <p className="mt-3 max-w-[70ch] leading-relaxed text-white/75">
          The installer isn&apos;t signed with a paid Windows certificate yet, so Windows doesn&apos;t know who made it. You will probably see “Windows protected your PC”, with an unknown publisher. If you got the file from this page and want to go on, choose
          <strong className="font-medium text-white"> More info</strong>, then <strong className="font-medium text-white">Run anyway</strong>. Leave your antivirus and SmartScreen switched on: Koala Client never needs them off.
        </p>
        <p className="mt-4 max-w-[70ch] leading-relaxed text-white/75">To make sure the file is the one we published, open PowerShell in your Downloads folder and compare the result with the SHA-256 above:</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-background p-4 font-mono text-sm">Get-FileHash .\{setup.file}</pre>
        <p className="mt-4 max-w-[70ch] leading-relaxed text-white/75">If it&apos;s different, delete the file and tell us. We never send builds by direct message, and no other site has them.</p>
      </section>

      <div className="mt-16 grid gap-14 md:grid-cols-2">
        <section>
          <h2 className={H2}>Updates</h2>
          <p className="mt-3 leading-relaxed text-white/75">
            The launcher looks for a new version when it opens, says what is new and how big it is, and waits for you to press Update. It downloads only what changed. Every update is signed by us and checked before anything is replaced, and your worlds, settings and accounts stay as they are.
          </p>
        </section>
        <section>
          <h2 className={H2}>Your PC</h2>
          <p className="mt-3 leading-relaxed text-white/75">
            So far it has been played on one gaming PC: Windows 11, a Ryzen 5 3600 and an NVIDIA RTX 2060. AMD and Intel graphics, laptops and Windows 10 are not tested yet, so we can&apos;t promise how they do. If you try one, we&apos;d love to hear how it went. Keep about 3 GB free.
          </p>
        </section>
      </div>

      <section className="mt-16">
        <h2 className={H2}>If something goes wrong</h2>
        <dl className="mt-5 divide-y divide-line border-y border-line">
          {TROUBLE.map((t) => (
            <div key={t.title} className="grid gap-1 py-4 md:grid-cols-[20rem_1fr] md:gap-6">
              <dt className="font-medium">{t.title}</dt>
              <dd className="leading-relaxed text-white/75">{t.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="bugs" className="mt-16 scroll-mt-24">
        <h2 className={H2}>Reporting a bug</h2>
        <p className="mt-3 max-w-[70ch] leading-relaxed text-white/75">
          Post it in <strong className="font-medium text-white">#bug-reports</strong> on{" "}
          <a href={DISCORD_URL} className={LINK}>
            our Discord
          </a>
          . Say what you did, what happened, and your graphics card. Koala Client sends nothing by itself, so please attach one of these files:
        </p>
        <ul className="mt-4 max-w-[70ch] list-disc space-y-3 pl-5 leading-relaxed text-white/75">
          <li>
            <strong className="font-medium text-white">The launcher opens:</strong> choose Settings, then Make a report. It shows you a file called <code className={CODE}>koala-report.txt</code>.
          </li>
          <li>
            <strong className="font-medium text-white">The installer fails:</strong> press Win + R and enter <code className={CODE}>%TEMP%\Koala-Client-Setup.log</code>.
          </li>
          <li>
            <strong className="font-medium text-white">The launcher doesn&apos;t open:</strong> press Win + R and enter <code className={CODE}>%APPDATA%\koala-client\logs\launcher.log</code>.
          </li>
        </ul>
        <p className="mt-4 max-w-[70ch] leading-relaxed text-white/75">
          They are plain text, so you can read them first. Your Windows name, account names, sign-ins, chat and server addresses are left out.
        </p>
        <p className="mt-4 leading-relaxed text-white/75">
          See also the{" "}
          <Link href="/docs/known-issues" className={LINK}>
            known issues
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
