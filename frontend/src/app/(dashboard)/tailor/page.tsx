"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Scissors } from "lucide-react";
import OrderFooter from "@/components/tailorComponents/OrderFooter";
import OrderForm from "@/components/tailorComponents/OrderForm";
import TailorSelector from "@/components/tailorComponents/TailorSelector";
import type { Tailor } from "@/components/tailorComponents/types";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { fetchProfile, type ProfileResponse } from "@/lib/profileApi";
import { listTailorRequests, sendTailorRequest, type TailorRequest } from "@/lib/tailorApi";

const TAILORS: Tailor[] = [
  { id: "zainab", name: "Zainab Shah", specialty: "Bridal and heavy formal", initials: "ZS" },
  { id: "haris", name: "Haris Murad", specialty: "Blazers and suits", initials: "HM" },
  { id: "rameen", name: "Rameen Khan", specialty: "Fusion and contemporary drapes", initials: "RK" },
];

function measurements(profile: ProfileResponse | null): string {
  if (!profile) return "";
  const parts: [string, number | null][] = [
    ["Height", profile.height_cm],
    ["Chest", profile.chest_cm],
    ["Waist", profile.waist_cm],
    ["Hips", profile.hips_cm],
  ];
  return parts
    .filter(([, value]) => value)
    .map(([label, value]) => `${label} ${Math.round(value ?? 0)}`)
    .join(", ");
}

export default function TailorPage() {
  const [tailorId, setTailorId] = useState(TAILORS[0].id);
  const [fabric, setFabric] = useState("Premium Silk Satin");
  const [occasion, setOccasion] = useState("Wedding Festivity");
  const [details, setDetails] = useState("");
  const [budget, setBudget] = useState(12000);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [requests, setRequests] = useState<TailorRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchProfile(), listTailorRequests()])
      .then(([prof, items]) => {
        if (cancelled) return;
        setProfile(prof);
        setRequests(items);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not load your tailoring requests."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const body = measurements(profile);

  async function submit() {
    if (sending) return;
    if (details.trim().length < 5) {
      setError("Describe the piece you want first.");
      return;
    }
    setSending(true);
    setError("");
    setSent(false);
    const tailor = TAILORS.find((t) => t.id === tailorId)?.name ?? "";
    try {
      await sendTailorRequest({
        garment_type: `${fabric} for ${occasion}`,
        measurements_note: `Tailor: ${tailor}. ${details.trim()}${body ? ` (${body} cm)` : ""}`,
        budget_pkr: budget,
      });
      setRequests(await listTailorRequests());
      setDetails("");
      setSent(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not send your request."));
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-7 pb-16 sm:px-8">
      <header className="mb-6">
        <h1 className="font-serif text-[30px] font-medium tracking-[-0.01em] text-[#181917]">Bespoke tailor</h1>
        <p className="mt-1 text-[13px] text-[#5F605B]">
          Describe a piece and save the request with your measurements. The tailors shown are sample profiles.
        </p>
      </header>
      <section className="space-y-6 rounded-2xl border border-[#E2DED4] bg-white p-5 md:p-7">
        <TailorSelector tailors={TAILORS} selectedId={tailorId} onSelect={setTailorId} />
        <OrderForm
          fabric={fabric}
          onFabricChange={setFabric}
          occasion={occasion}
          onOccasionChange={setOccasion}
          details={details}
          onDetailsChange={setDetails}
          metrics={body ? `${body} cm` : "No measurements saved"}
        />
        {!loading && !body && (
          <p className="text-[12px] text-[#5F605B]">
            <Link href="/avatar" className="font-semibold text-[#181917] underline">
              Add your measurements
            </Link>{" "}
            so the tailor has them.
          </p>
        )}
        {error && (
          <p role="alert" className="text-[12.5px] text-red-600">
            {error}
          </p>
        )}
        {sent && (
          <p role="status" className="text-[12.5px] font-medium text-[#5C6B52]">
            Request saved. You can see it below.
          </p>
        )}
        <OrderFooter
          allocatedCash={budget}
          onCashChange={setBudget}
          onSubmit={() => {
            void submit();
          }}
          sending={sending}
          disabled={loading}
          maxCash={50000}
        />
      </section>

      <section className="mt-5 rounded-2xl border border-[#E2DED4] bg-white p-5 md:p-7">
        <h2 className="mb-3 text-[15px] font-semibold">Your requests</h2>
        {loading ? (
          <p className="text-[12.5px] text-[#5F605B]">Loading your requests…</p>
        ) : requests.length === 0 ? (
          <p className="text-[12.5px] text-[#5F605B]">None yet.</p>
        ) : (
          <ul className="divide-y divide-[#F0ECE4]">
            {requests.map((item) => (
              <li key={item.id} className="flex gap-3 py-3.5">
                <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-[#5C6B52]" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">{item.garment_type}</p>
                  <p className="text-[12px] text-[#5F605B]">{item.measurements_note}</p>
                </div>
                <div className="shrink-0 text-right text-[12px]">
                  <p className="font-semibold">PKR {item.budget_pkr.toLocaleString("en-PK")}</p>
                  <p className="capitalize text-[#5F605B]">{item.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
