import { Suspense } from "react";
import { Jost, Oswald } from "next/font/google";
import Link from "next/link";
import { AuthGate } from "@/components/auth/auth-context";
import { Logo } from "@/components/auth/auth-ui";
import { requireUser } from "@/lib/session";

const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });

const NAV_ITEMS = [{ href: "/dashboard", label: "Overview" }];

async function UserName() {
  const user = await requireUser();
  return <span className="truncate text-sm font-medium">{user.name}</span>;
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    // proxy.ts and requireUser() guard requests; the gate covers Back after logout.
    <AuthGate allow="authenticated">
      <div
        className={`${oswald.variable} ${jost.variable} flex flex-1 flex-col bg-cream font-body text-brand md:flex-row`}
      >
        <aside className="flex items-center gap-6 border-b border-brand/10 bg-white/50 px-4 py-3 md:w-60 md:flex-col md:items-stretch md:border-r md:border-b-0 md:py-5">
          <Logo />
          <nav aria-label="Dashboard" className="flex gap-1 md:flex-col">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-2 text-sm font-medium transition-colors hover:bg-brand/10"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 items-center justify-end border-b border-brand/10 px-4 md:px-8">
            <Suspense fallback={<span className="h-4 w-24 animate-pulse rounded bg-brand/10" />}>
              <UserName />
            </Suspense>
          </header>
          <main className="flex-1 p-4 md:p-8">{children}</main>
        </div>
      </div>
    </AuthGate>
  );
}
