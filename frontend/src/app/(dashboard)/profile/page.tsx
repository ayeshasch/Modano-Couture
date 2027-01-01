// app/profile/page.tsx
"use client";

import { useEffect, useState } from "react";
import ProfileIdentityForm from "@/components/profileComponents/ProfileIdentityForm";
import ProfileDangerZone from "@/components/profileComponents/ProfileDangerZone";
import ProfilePasswordSection from "@/components/profileComponents/ProfilePasswordSection";
import ProfileCouturePreferences from "@/components/profileComponents/ProfileCouturePreferences";
import ProfileMeasurements from "@/components/profileComponents/ProfileMeasurements";
import { Moon, Sun } from "lucide-react";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import Segmented from "@/components/ui/Segmented";
import { Loading } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  fetchProfile,
  type ProfileResponse,
} from "@/lib/profileApi";
import {
  getUserDisplayName,
  getUserInitials,
  useAuthStore,
} from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";

type ProfileState = {
  uid: string;
  profile: ProfileResponse | null;
  error: string | null;
};

const TABS = [
  { id: "personal", label: "Personal details", desc: "Your name and sign-in email." },
  { id: "measurements", label: "Measurements", desc: "For size advice, your avatar and tailoring." },
  { id: "preferences", label: "Couture preferences and privacy", desc: "The styles you wear, and what Modano may do with your photos." },
  { id: "appearance", label: "Appearance", desc: "Choose how Modano looks." },
  { id: "password", label: "Change password", desc: "Keep your account secure." },
];

export default function ProfilePage() {
  const [active, setActive] = useState("personal");
  const [profileState, setProfileState] = useState<ProfileState | null>(null);
  const user = useAuthStore((state) => state.user);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggle);
  const uid = user?.uid ?? null;

  // Other pages link straight to one part, such as /profile#preferences.
  useEffect(() => {
    const wanted = window.location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (TABS.some((tab) => tab.id === wanted)) setActive(wanted);
  }, []);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;

    fetchProfile()
      .then((profile) => {
        if (cancelled) return;
        setProfileState({ uid, profile, error: null });
        if (profile.full_name) {
          useAuthStore.getState().setLocalDisplayName(profile.full_name);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setProfileState({
          uid,
          profile: null,
          error: getApiErrorMessage(err, "Could not load your profile."),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [uid]);

  const current =
    profileState && profileState.uid === uid ? profileState : null;
  const profile = current?.profile ?? null;
  const profileError = current?.error ?? null;
  const loadingProfile = Boolean(uid) && !current;
  const displayName = profile?.full_name?.trim() || getUserDisplayName(user);
  const email = user?.email ?? "";
  const handle = email ? `@${email.split("@")[0]}` : "";
  const tab = TABS.find((t) => t.id === active)!;

  function handleProfileSaved(saved: ProfileResponse) {
    if (!uid) return;
    setProfileState({ uid, profile: saved, error: null });
    if (saved.full_name) {
      useAuthStore.getState().setLocalDisplayName(saved.full_name);
    }
  }

  return (
    <Page>
      <PageHeading label="Your account" title="Profile and Settings" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-9 lg:grid-cols-[250px_minmax(0,820px)] lg:items-start xl:gap-x-24">
        <aside className="lg:sticky lg:top-24">
          <div className="mb-7 flex items-center gap-4">
            {user?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.photoURL} alt="" className="h-14 w-14 rounded-full object-cover" />
            ) : (
              <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-wash text-[20px] text-ink">
                {getUserInitials(user)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[17px] text-ink">{displayName}</p>
              <p className="truncate text-[14px] text-ink-2">{handle}</p>
            </div>
          </div>
          <nav aria-label="Settings" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={active === t.id ? "page" : undefined}
                onClick={() => setActive(t.id)}
                className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-4 text-left text-[15.5px] transition-colors duration-300 ${
                  active === t.id ? "bg-wash text-ink" : "text-ink-2 hover:bg-sunken hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </aside>

        <div key={active} className="page-in lg:pt-2">
          <SectionTitle>{tab.label}</SectionTitle>
          <p className="-mt-2 mb-7 text-[15px] text-ink-2">{tab.desc}</p>
          {active === "appearance" ? (
            <div className="flex flex-wrap items-center justify-between gap-5 border-y border-line py-5">
              <div>
                <p className="text-[15.5px] text-ink">Theme</p>
                <p className="mt-0.5 text-[14.5px] text-ink-2">Kept on this device.</p>
              </div>
              <Segmented
                label="Theme"
                options={[
                  { id: "light", label: <><Sun className="h-4 w-4" strokeWidth={1.6} aria-hidden /> Light</> },
                  { id: "dark", label: <><Moon className="h-4 w-4" strokeWidth={1.6} aria-hidden /> Dark</> },
                ]}
                value={theme}
                onChange={(next) => {
                  if (next !== theme) toggleTheme();
                }}
              />
            </div>
          ) : active === "password" ? (
            <ProfilePasswordSection />
          ) : loadingProfile ? (
            <Loading>Loading your profile…</Loading>
          ) : active === "personal" ? (
            <>
              <ProfileIdentityForm
                key={uid ?? "signed-out"}
                defaultName={displayName}
                defaultEmail={email}
                profile={profile}
                profileError={profileError}
                onSaved={handleProfileSaved}
              />
              <ProfileDangerZone />
            </>
          ) : active === "preferences" ? (
            <ProfileCouturePreferences profile={profile} profileError={profileError} onSaved={handleProfileSaved} />
          ) : (
            <ProfileMeasurements profile={profile} profileError={profileError} onSaved={handleProfileSaved} />
          )}
        </div>
      </div>
    </Page>
  );
}
