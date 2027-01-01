import { Suspense } from "react";
import { requireUser } from "@/lib/session";

async function Overview() {
  // Checked here too: layouts don't re-run on client-side navigation.
  const user = await requireUser();

  return (
    <>
      <h1 className="font-heading text-3xl font-semibold uppercase">Welcome, {user.name}</h1>
      <section className="mt-6 rounded-[24px] border border-brand/10 bg-white/60 p-6">
        <p className="text-sm text-brand/60">Your dashboard content will appear here.</p>
      </section>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-9 w-64 animate-pulse rounded-lg bg-brand/10" />}>
      <Overview />
    </Suspense>
  );
}
