import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 pt-32 pb-24 lg:px-10">
      <h1 className="text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]">There&apos;s nothing on this branch</h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">The page may have moved, or the address has a typo.</p>
      <p className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="inline-flex h-12 items-center rounded-xl bg-sakura px-6 font-medium text-background hover:bg-[#f9c2da]">
          Go to the home page
        </Link>
        <Link href="/docs" className="inline-flex h-12 items-center rounded-xl bg-plum-lit px-6 font-medium hover:bg-line">
          Open the guide
        </Link>
      </p>
    </main>
  );
}
