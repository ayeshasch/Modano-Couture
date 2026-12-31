"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import OrderForm from "@/components/tailorComponents/OrderForm";
import TailorPreview from "@/components/tailorComponents/TailorPreview";
import TailorSelector from "@/components/tailorComponents/TailorSelector";
import type { Tailor } from "@/components/tailorComponents/types";
import Button from "@/components/ui/Button";
import { linkClass } from "@/components/ui/buttonStyles";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import { ErrorNote, Loading } from "@/components/ui/States";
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
    <Page>
      <PageHeading
        label="Made for you"
        title="Bespoke Tailor"
        intro="Describe a piece and save the request with your measurements."
      />
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] lg:items-start xl:gap-x-24">
        <section aria-label="Choose your tailor">
          <SectionTitle>Choose Your Tailor</SectionTitle>
          <div className="-mx-4">
            <TailorSelector tailors={TAILORS} selectedId={tailorId} onSelect={setTailorId} />
          </div>
          <p className="mt-5 border-t border-line pt-4 text-[14.5px] leading-relaxed text-ink-2">
            These are sample profiles to show how requests work. They are not real tailors taking commissions, so nobody
            will contact you.
          </p>
        </section>

        <form
          aria-label="Your request"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <SectionTitle>Your request</SectionTitle>
          <OrderForm
            fabric={fabric}
            onFabricChange={setFabric}
            occasion={occasion}
            onOccasionChange={setOccasion}
            details={details}
            onDetailsChange={setDetails}
            budget={budget}
            onBudgetChange={setBudget}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-y border-line py-4 text-[15px]">
              <span className="text-ink-2">
                {loading ? "Checking your measurements…" : body ? `${body} cm` : "No measurements saved yet"}
              </span>
              {!loading && (
                <Link href="/avatar" className={linkClass}>
                  {body ? "Change measurements" : "Add your measurements"}
                </Link>
              )}
            </div>
            <TailorPreview details={details} fabric={fabric} />
          </OrderForm>
          {error && <ErrorNote className="mt-6">{error}</ErrorNote>}
          {sent && (
            <p role="status" className="reveal mt-6 text-[15px] text-moss">
              Request saved. You can see it below.
            </p>
          )}
          <Button type="submit" look="key" size="lg" className="mt-7 w-full" busy={sending} disabled={sending || loading}>
            {sending ? "Sending…" : "Send request"}
          </Button>
        </form>
      </div>

      <section aria-label="Your requests" className="mt-16">
        <SectionTitle>Your requests</SectionTitle>
        {loading ? (
          <Loading>Loading your requests…</Loading>
        ) : requests.length === 0 ? (
          <p className="border-t border-line py-5 text-[15px] text-ink-2">None yet. Requests you send are kept here.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {requests.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-x-10 gap-y-2 py-5">
                <div className="min-w-0 max-w-[80ch]">
                  <p className="text-[16px] text-ink">{item.garment_type}</p>
                  <p className="mt-1 break-words text-[14.5px] leading-relaxed text-ink-2">{item.measurements_note}</p>
                </div>
                <div className="shrink-0 text-[15px] sm:text-right">
                  <p className="tabular-nums text-ink">PKR {item.budget_pkr.toLocaleString("en-US")}</p>
                  <p className="mt-1 text-[14px] capitalize text-ink-2">{item.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}
