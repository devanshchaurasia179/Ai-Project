import Image from "next/image";
import Link from "next/link";
import { assets } from "@/lib/assets";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { HeroConnectors } from "./hero-connectors";

/* Landing page hero: header, headline, CTAs and the book-pile artwork with tilted cards. */

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Integrations", href: "#integrations" },
  { label: "Pricing", href: "#pricing" },
];

const SIGN_UP_PATH = AUTH_ROUTES.unauthenticated;

export function Hero() {
  return (
    // From lg up the hero is exactly one screen tall: sizes below use vh so the whole
    // composition scales with the viewport height instead of overflowing it.
    <section className="relative isolate flex flex-col overflow-hidden bg-paper text-ink lg:h-dvh lg:min-h-[480px]">
      {/* Soft light behind the headline */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80%] bg-[radial-gradient(60%_55%_at_50%_30%,rgba(255,255,255,0.85),transparent)]"
      />

      <Header />

      <div className="relative mx-auto flex w-full max-w-[1280px] flex-col px-5 pb-12 sm:px-8 lg:min-h-0 lg:flex-1 lg:pb-[2vh] xl:px-12">
        <HeroConnectors />

        <LearnCutGrowBadge className="absolute right-8 top-[2vh] hidden lg:block xl:right-12" />

        <SideCard anchor="upload" className="left-8 top-[9%] w-[clamp(160px,23vh,215px)] -rotate-6 xl:left-12">
          <WaveIcon />
          <p className="mt-[1.6vh] text-[clamp(0.95rem,2.3vh,1.25rem)] font-bold leading-snug tracking-tight">
            Upload. Extract. Learn.
          </p>
          <p className="mt-[0.8vh] text-[clamp(0.75rem,1.6vh,0.875rem)] leading-relaxed text-ink/60">
            From any notes or YouTube video
          </p>
        </SideCard>

        <SideCard anchor="reels" className="right-8 top-[30%] w-[clamp(160px,23vh,210px)] rotate-6 xl:right-12">
          <div className="flex items-center">
            <Avatars people={REEL_CREATORS} size="sm" />
            <span className="ml-1.5 flex h-7 w-7 items-center justify-center text-ink/50">
              <PlusIcon />
            </span>
          </div>
          <p className="mt-[1.6vh] text-[clamp(0.95rem,2.3vh,1.25rem)] font-bold leading-snug tracking-tight">
            Create your own reels.
          </p>
          <p className="mt-[0.8vh] text-[clamp(0.75rem,1.6vh,0.875rem)] leading-relaxed text-ink/60">
            Short lessons, with examples.
          </p>
        </SideCard>

        {/* Headline and CTAs */}
        <div className="mx-auto max-w-3xl shrink-0 pt-10 text-center sm:pt-14 lg:pt-[2.5vh]">
          <h1 className="font-headline text-[3.25rem] leading-[0.95] tracking-tight sm:text-7xl lg:text-[clamp(2.75rem,9.5vh,5.25rem)]">
            Learn Smarter,
            <span className="block italic text-ember">in Shorter Time.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[30rem] text-lg leading-relaxed text-ink/75 lg:mt-[2.2vh] lg:max-w-[clamp(24rem,55vh,30rem)] lg:text-[clamp(0.9rem,2.2vh,1.2rem)]">
            Turn long lectures, notes or YouTube videos into short, engaging lessons with LearnCut AI.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 lg:mt-[3vh]">
            <Link
              href={SIGN_UP_PATH}
              className="group inline-flex h-13 items-center gap-2.5 rounded-full bg-ink px-7 text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(27,42,74,0.9)] transition hover:-translate-y-0.5 hover:bg-ink/90 lg:h-[clamp(2.5rem,5.6vh,3.25rem)] lg:px-[clamp(1.25rem,3vh,1.75rem)] lg:text-[clamp(0.8rem,1.75vh,0.95rem)]"
            >
              Get started free
              <ArrowRightIcon className="transition group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#demo"
              className="group inline-flex items-center gap-3 text-[15px] font-semibold transition hover:text-ember lg:text-[clamp(0.8rem,1.75vh,0.95rem)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white transition group-hover:bg-ember lg:h-[clamp(1.75rem,4vh,2.25rem)] lg:w-[clamp(1.75rem,4vh,2.25rem)]">
                <PlayIcon className="ml-0.5 h-3.5 w-3.5" />
              </span>
              Watch demo
            </a>
          </div>
        </div>

        <BookPile />

        {/* Social proof, bottom left on desktop */}
        <div className="mt-10 flex flex-col items-center text-center lg:absolute lg:bottom-[5vh] lg:left-8 lg:mt-0 lg:items-start lg:text-left xl:left-12">
          <span aria-hidden className="mb-[1.5vh] hidden h-px w-8 bg-ember lg:block" />
          <p className="text-[15px] font-medium leading-snug text-ink/80 lg:text-[clamp(0.75rem,1.7vh,0.95rem)]">
            Trusted by 100K+
            <br className="hidden lg:block" /> learners and creators
          </p>
          <div className="mt-4 flex items-center lg:mt-[1.5vh]">
            <Avatars people={LEARNERS} size="md" />
            <span className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-paper bg-white text-ink/70 shadow-sm lg:h-[clamp(1.9rem,4.4vh,2.5rem)] lg:w-[clamp(1.9rem,4.4vh,2.5rem)]">
              <PlusIcon />
            </span>
          </div>
        </div>

        {/* Tagline, bottom right on desktop */}
        <div className="absolute bottom-[6vh] right-8 hidden lg:block xl:right-12">
          <SparkleIcon className="mb-[1.2vh] ml-9 h-[clamp(0.9rem,2vh,1.25rem)] w-[clamp(0.9rem,2vh,1.25rem)] text-ember" />
          <div className="flex items-start gap-4">
            <span aria-hidden className="mt-2.5 h-px w-6 bg-ember" />
            <p className="text-[clamp(0.75rem,1.7vh,0.95rem)] leading-snug text-ink/70">
              Shorter videos.
              <br />
              Bigger understanding.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Header ---------- */

function Header() {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-[1280px] shrink-0 items-center justify-between gap-6 px-5 pt-5 sm:px-8 sm:pt-6 lg:pt-[2.5vh] xl:px-12">
      <Link href="/" aria-label="LearnCut AI home" className="shrink-0">
        <Logo />
      </Link>
      <nav
        aria-label="Primary"
        className="hidden items-center gap-1 rounded-full border border-ink/10 bg-white/60 p-1.5 shadow-[0_1px_2px_rgba(27,42,74,0.05)] backdrop-blur-md md:flex"
      >
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="rounded-full px-4 py-2 text-sm font-medium text-ink/80 transition hover:bg-ink/5 hover:text-ink lg:px-5"
          >
            {link.label}
          </a>
        ))}
      </nav>
      <Link
        href={SIGN_UP_PATH}
        className="group inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink/90 sm:px-6"
      >
        Get the app
        <ArrowRightIcon className="transition group-hover:translate-x-0.5" />
      </Link>
    </header>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden>
        <rect x="2" y="3" width="7" height="28" rx="3.5" fill="#1b2a4a" />
        <path
          d="M12.5 6.6c0-2.3 2.5-3.7 4.5-2.5l13.3 8.4c2.3 1.5 2.3 4.9 0 6.4L17 27.3c-2 1.3-4.5-.2-4.5-2.5V6.6Z"
          fill="#d4672f"
        />
      </svg>
      <span className="text-[22px] font-bold tracking-tight text-ink">
        LearnCut <span className="text-ember">AI</span>
      </span>
    </span>
  );
}

/* ---------- Artwork ---------- */

type ChipProps = {
  title: string;
  sub: string;
  /** Show `sub` as a small tag instead of plain text. */
  tag?: boolean;
  icon: React.ReactNode;
  className: string;
  /** Connector end point (see HeroConnectors). */
  anchor?: string;
};

const CHIPS: ChipProps[] = [
  {
    title: "Concepts",
    sub: "In 60 seconds",
    icon: <IconTile round><PlayIcon className="ml-0.5 h-3 w-3" /></IconTile>,
    className: "left-[-1%] top-[-9%] -rotate-6",
  },
  {
    title: "Piles of Notes",
    sub: "Extracted",
    tag: true,
    icon: <IconTile><DocsIcon /></IconTile>,
    className: "left-[-19%] top-[33%] -rotate-[8deg]",
  },
  {
    title: "Notes",
    sub: "Made simple",
    icon: <IconTile><BookIcon /></IconTile>,
    className: "left-[15%] top-[31%] -rotate-3",
  },
  {
    title: "Boring Lectures",
    sub: "Summarized",
    tag: true,
    icon: <IconTile><VideoIcon /></IconTile>,
    className: "left-[66%] top-[-11%] rotate-6",
  },
  {
    title: "Examples",
    sub: "Like never before",
    icon: <IconTile round tone="ember"><BulbIcon /></IconTile>,
    className: "left-[74%] top-[19%] rotate-[8deg]",
    anchor: "examples",
  },
];

function BookPile() {
  return (
    // Below lg the artwork flows at full width. From lg up it fills whatever height is left
    // under the CTAs (capped at 46vw wide), and the chips are placed relative to it.
    <div className="relative mt-14 sm:mt-16 lg:mt-[7vh] lg:min-h-0 lg:flex-1">
      <div className="lg:absolute lg:inset-0 lg:flex lg:items-end lg:justify-center">
        <div className="relative mx-auto w-full max-w-[560px] lg:mx-0 lg:h-[min(100%,26.6vw)] lg:w-auto lg:max-w-none">
          <Image
            src={assets.booksLanding}
            alt="A pile of lecture binders, notes and textbooks next to a coffee mug and a tablet playing a video lesson"
            width={1649}
            height={954}
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1024px) 46vw, (min-width: 640px) 560px, 92vw"
            className="relative h-auto w-full select-none lg:h-full lg:w-auto"
          />

          {/* Tilted cards; decorative, so hidden from screen readers and small screens */}
          <div aria-hidden className="hidden md:block">
            <div
              data-anchor="thumb"
              className="absolute left-[-17%] top-[10%] w-[13%] -rotate-[8deg] rounded-xl border-[5px] border-white bg-white shadow-[0_18px_30px_-16px_rgba(27,42,74,0.45)]"
            >
              <MountainThumb />
            </div>
            {CHIPS.map((chip) => (
              <Chip key={chip.title} {...chip} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Chip({ title, sub, tag, icon, className, anchor }: ChipProps) {
  return (
    <div
      className={`absolute flex items-center gap-[clamp(0.5rem,1.3vh,0.75rem)] whitespace-nowrap rounded-[clamp(0.75rem,2vh,1rem)] border border-ink/5 bg-white py-[clamp(0.35rem,1.1vh,0.625rem)] pl-[clamp(0.35rem,1.1vh,0.625rem)] pr-[clamp(0.75rem,2.2vh,1.25rem)] shadow-[0_18px_36px_-18px_rgba(27,42,74,0.45)] ${className}`}
      data-anchor={anchor}
    >
      {icon}
      <div className="leading-tight">
        <p className="text-[clamp(0.75rem,1.75vh,1rem)] font-semibold tracking-tight text-ink">{title}</p>
        {tag ? (
          <span className="mt-1 inline-block rounded-md bg-beige px-1.5 py-0.5 text-[clamp(0.625rem,1.35vh,0.75rem)] font-medium text-ink/60">
            {sub}
          </span>
        ) : (
          <p className="mt-0.5 text-[clamp(0.65rem,1.5vh,0.8125rem)] text-ink/60">{sub}</p>
        )}
      </div>
    </div>
  );
}

function IconTile({
  children,
  round,
  tone = "ink",
}: {
  children: React.ReactNode;
  round?: boolean;
  tone?: "ink" | "ember";
}) {
  return (
    <span
      className={`flex h-[clamp(1.6rem,4vh,2.25rem)] w-[clamp(1.6rem,4vh,2.25rem)] shrink-0 items-center justify-center text-white ${round ? "rounded-full" : "rounded-lg"} ${tone === "ember" ? "bg-ember" : "bg-ink"}`}
    >
      {children}
    </span>
  );
}

function MountainThumb() {
  return (
    <svg viewBox="0 0 80 96" className="block h-auto w-full rounded-md" aria-hidden>
      <defs>
        <linearGradient id="thumb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e4dc" />
          <stop offset="1" stopColor="#b9b2a8" />
        </linearGradient>
      </defs>
      <rect width="80" height="96" fill="url(#thumb-sky)" />
      <path d="M0 70 L22 38 L32 50 L48 24 L80 66 V96 H0Z" fill="#6f6a64" />
      <path d="M48 24 L40 36 L46 34 L52 40 L56 34Z" fill="#f4f1ec" />
      <path d="M0 80 L18 62 L36 76 L58 58 L80 74 V96 H0Z" fill="#3e3b38" />
    </svg>
  );
}

function SideCard({
  anchor,
  className,
  children,
}: {
  anchor: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-anchor={anchor}
      className={`absolute z-10 hidden rounded-[clamp(1rem,3vh,1.5rem)] border border-ink/5 bg-white p-[clamp(0.9rem,2.6vh,1.5rem)] shadow-[0_24px_48px_-24px_rgba(27,42,74,0.35)] lg:block ${className}`}
    >
      {children}
    </div>
  );
}

function LearnCutGrowBadge({ className }: { className: string }) {
  return (
    <div aria-hidden className={`h-[clamp(72px,13vh,120px)] w-[clamp(72px,13vh,120px)] ${className}`}>
      <div className="relative h-full w-full">
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full motion-safe:animate-[spin_30s_linear_infinite]">
          <defs>
            <path id="badge-ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
          </defs>
          <text className="fill-ink text-[11px] font-semibold uppercase" letterSpacing="3.2">
            <textPath href="#badge-ring" textLength="272">
              Learn · Cut · Grow · Learn · Cut · Grow ·
            </textPath>
          </text>
        </svg>
        <span className="absolute inset-0 flex items-center justify-center">
          <svg width="28" height="30" viewBox="0 0 28 30" fill="none">
            <path d="M3 4.2c0-2.4 2.6-3.8 4.6-2.6l17 10.4c2 1.2 2 4 0 5.2l-17 10.4C5.6 28.8 3 27.4 3 25V4.2Z" fill="#d4672f" />
          </svg>
        </span>
        <SparkleIcon className="absolute -bottom-3 left-1/2 h-3.5 w-3.5 -translate-x-1/2 text-ink" />
      </div>
    </div>
  );
}

/* ---------- Avatars ---------- */

type Person = { initials: string; from: string; to: string };

const LEARNERS: Person[] = [
  { initials: "AR", from: "#f3c9a8", to: "#c98a5e" },
  { initials: "MK", from: "#d9c2a7", to: "#8f6e52" },
  { initials: "SJ", from: "#c8b6a6", to: "#6e5a4c" },
  { initials: "DP", from: "#e7b99a", to: "#a8674a" },
];

const REEL_CREATORS: Person[] = LEARNERS.slice(0, 3);

function Avatars({ people, size }: { people: Person[]; size: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8 text-[10px]" : "h-10 w-10 text-xs";
  return (
    <div className="flex -space-x-2">
      {people.map((p) => (
        <span
          key={p.initials}
          className={`flex items-center justify-center rounded-full border-2 border-white font-semibold text-white shadow-sm ${box}`}
          style={{ backgroundImage: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
        >
          {p.initials}
        </span>
      ))}
    </div>
  );
}

/* ---------- Icons ---------- */

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function ArrowRightIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={2}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function PlayIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M7 4.8c0-1.5 1.6-2.4 2.9-1.6l10.4 6.6c1.2.8 1.2 2.6 0 3.4L9.9 19.8C8.6 20.6 7 19.7 7 18.2V4.8Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function SparkleIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0c.6 6.3 5.7 11.4 12 12-6.3.6-11.4 5.7-12 12-.6-6.3-5.7-11.4-12-12C6.3 11.4 11.4 6.3 12 0Z" />
    </svg>
  );
}

function WaveIcon() {
  return (
    <span className="flex h-9 w-9 items-center justify-center text-ink">
      <svg width="28" height="28" viewBox="0 0 28 28" {...stroke} strokeWidth={2.2}>
        <path d="M4 12v4M9 8v12M14 4v20M19 9v10M24 12v4" />
      </svg>
    </span>
  );
}

function DocsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <path d="M8 3h8l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M16 3v4h4M9.5 12h6M9.5 15.5h6" />
      <path d="M4 7v12a2 2 0 0 0 2 2h9" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5v13c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5v-13Z" />
      <path d="M12 6v13" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M10 9.5v5l4.5-2.5-4.5-2.5Z" fill="currentColor" />
    </svg>
  );
}

function BulbIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" />
    </svg>
  );
}
