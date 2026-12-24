import { Button } from "@influsetu/ui";
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-semibold">InfluSetu</h1>
      <p className="text-slate-600">
        AI-powered influencer intelligence, marketing automation &amp; brand collaboration platform.
        Discovery, campaigns, billing and the AI agent all run end to end on mock data — log in or
        register to try them.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/register"><Button>Create an account</Button></Link>
        <Link href="/login"><Button variant="secondary">Log in</Button></Link>
        <Link href="/calculators"><Button variant="ghost">Free Calculators (no login)</Button></Link>
      </div>
      <div className="flex flex-wrap justify-center gap-3 text-xs text-slate-400">
        <Link href="/admin">Super Admin shell</Link>
        <Link href="/brand">Brand shell</Link>
        <Link href="/influencer">Influencer shell</Link>
      </div>
    </main>
  );
}
