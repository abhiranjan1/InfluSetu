"use client";

import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, authedPost, ApiError } from "@/lib/api";

interface Transaction {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
}

interface Usage {
  plan: string;
  credits: number;
  recentTransactions: Transaction[];
}

interface TopupOrder {
  paymentOrderId: string;
  razorpayOrderId: string;
  amountInPaise: number;
  currency: string;
  razorpayKeyId: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const RAZORPAY_CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

/** Loads the Razorpay Checkout script once and caches the in-flight promise across calls. */
let razorpayScriptPromise: Promise<void> | null = null;
function loadRazorpayScript(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = RAZORPAY_CHECKOUT_SRC;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Could not load the Razorpay Checkout script."));
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

export default function BillingPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <Billing />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function Billing() {
  const [usage, setUsage] = useState<Usage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [topupAmount, setTopupAmount] = useState("500");
  const [topupMessage, setTopupMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await authedGet<Usage>("/billing/usage");
      setUsage(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load billing usage.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleTopup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setTopupMessage(null);
    try {
      const order = await authedPost<TopupOrder>("/billing/topup", { amountInRupees: Number(topupAmount) });

      if (!order.razorpayKeyId) {
        setTopupMessage("Order created, but no RAZORPAY_KEY_ID is configured on the API yet — the Checkout popup needs that to open.");
        return;
      }

      await loadRazorpayScript();
      if (!window.Razorpay) {
        setTopupMessage("Razorpay's Checkout script didn't load (network blocked?), so the payment popup can't open.");
        return;
      }

      const checkout = new window.Razorpay({
        key: order.razorpayKeyId,
        amount: order.amountInPaise,
        currency: order.currency,
        order_id: order.razorpayOrderId,
        name: "InfluSetu",
        description: "Credit top-up",
        handler: () => {
          // Crediting itself happens server-side via the Razorpay webhook (handleWebhook in
          // billing.service.ts), not from anything the client reports here — a client callback
          // can be skipped or spoofed, so it is never treated as proof of payment. This handler
          // only updates what the person sees next.
          setTopupMessage("Payment submitted — your credit balance will update within a few seconds once Razorpay's webhook confirms it.");
          setTimeout(load, 4000);
        },
        modal: {
          ondismiss: () => setTopupMessage("Checkout closed before completing payment — no charge was made."),
        },
      });
      checkout.open();
    } catch (err) {
      setTopupMessage(
        err instanceof ApiError
          ? `Could not create order: ${err.message} (expected until real RAZORPAY_KEY_ID/SECRET are set in .env)`
          : err instanceof Error
            ? err.message
            : "Could not reach the API.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (error) return <main className="p-8 text-sm text-red-600">{error}</main>;
  if (!usage) return <main className="p-8 text-sm text-neutral-500">Loading...</main>;

  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Billing &amp; Usage</h1>
      </header>

      <section className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Plan</p>
          <p className="mt-1 text-xl font-semibold">{usage.plan}</p>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Credit balance</p>
          <p className="mt-1 text-xl font-semibold">{usage.credits}</p>
        </div>
      </section>

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">Top up credits</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Opens the real Razorpay Checkout popup. Requires a real Razorpay account — this will error until{" "}
          <code>RAZORPAY_KEY_ID</code> / <code>RAZORPAY_KEY_SECRET</code> are set in the API&apos;s <code>.env</code>; the
          credit balance only updates once Razorpay&apos;s webhook confirms payment server-side, never from the popup alone.
        </p>
        <form onSubmit={handleTopup} className="mt-3 flex items-end gap-3">
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Amount (₹)
            <input
              type="number"
              min={50}
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              className="mt-1 w-32 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            />
          </label>
          <button disabled={busy} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            Create order
          </button>
        </form>
        {topupMessage && <p className="mt-3 text-sm text-neutral-600">{topupMessage}</p>}
      </section>

      <section>
        <h2 className="text-lg font-medium">Recent activity</h2>
        {usage.recentTransactions.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">No credit activity yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-100 rounded-lg border border-neutral-200">
            {usage.recentTransactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between p-3 text-sm">
                <span className="capitalize text-neutral-700">{t.reason.replaceAll("_", " ").toLowerCase()}</span>
                <span className={t.amount < 0 ? "text-red-600" : "text-green-700"}>
                  {t.amount > 0 ? "+" : ""}
                  {t.amount}
                </span>
                <span className="text-xs text-neutral-400">{new Date(t.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
