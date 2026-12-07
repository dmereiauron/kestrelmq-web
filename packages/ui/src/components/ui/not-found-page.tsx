import Link from "next/link";
import { ArrowLeft, ArrowRight, Unplug } from "lucide-react";
import { KestrelLogo } from "../logo";

export function NotFoundPage({
  homeHref,
  homeLabel,
  secondaryHref,
  secondaryLabel,
}: {
  homeHref: string;
  homeLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
}) {
  return (
    <main className="flex min-h-svh flex-col bg-bg-base px-6 text-text-primary">
      <div className="mx-auto w-full max-w-6xl py-7">
        <KestrelLogo href={homeHref} />
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center pb-24 text-center">
        <div className="mb-8 flex size-16 items-center justify-center rounded-2xl border border-border bg-bg-elevated text-accent-primary">
          <Unplug className="size-7" aria-hidden="true" />
        </div>
        <p className="mb-4 font-mono text-sm tracking-[0.2em] text-accent-primary">ERROR 404</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">This route leads nowhere.</h1>
        <p className="mt-5 max-w-md text-base leading-7 text-text-secondary">
          We couldn’t find that page. The link may be out of date, or the address may have a typo.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href={homeHref} className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent-primary px-5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <ArrowLeft className="size-4" aria-hidden="true" />{homeLabel}
          </Link>
          <Link href={secondaryHref} className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium transition-colors hover:bg-bg-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            {secondaryLabel}<ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  );
}
