// app/profile/page.tsx
"use client";

import { useEffect, useState } from "react";
import ProfileIdentityForm from "@/components/profileComponents/ProfileIdentityForm";
import ProfileDangerZone from "@/components/profileComponents/ProfileDangerZone";
import ProfilePasswordSection from "@/components/profileComponents/ProfilePasswordSection";
import ProfileCouturePreferences from "@/components/profileComponents/ProfileCouturePreferences";
import ProfileMeasurements from "@/components/profileComponents/ProfileMeasurements";
import { User, Lock, Sparkles, Ruler } from "lucide-react";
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

type ProfileState = {
  uid: string;
  profile: ProfileResponse | null;
  error: string | null;
};

const TABS = [
  { id: "personal", label: "Personal details", desc: "Update your name and public information", icon: User },
  { id: "password", label: "Change password", desc: "Update your password to keep your account secure", icon: Lock },
  { id: "preferences", label: "Couture preferences", desc: "Style categories that define your wardrobe aesthetic", icon: Sparkles },
  { id: "measurements", label: "Measurements", desc: "For size advice, your avatar and tailoring", icon: Ruler },
];

export default function ProfilePage() {
  const [active, setActive] = useState("personal");
  const [profileState, setProfileState] = useState<ProfileState | null>(null);
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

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
    <main className="mx-auto max-w-6xl min-h-screen px-4 py-5 md:px-8 md:py-7 pb-16">
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4">
        {/* LEFT SIDEBAR */}
        <aside className="flex flex-col gap-3">
          <div className="bg-white border border-[#E2DED4] rounded-2xl p-5 flex flex-col items-center text-center">
            <div className="relative mb-3">
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.photoURL}
                  alt={displayName}
                  className="w-[72px] h-[72px] rounded-full object-cover border-2 border-[#E2DED4]"
                />
              ) : (
                <div
                  aria-label={displayName}
                  className="w-[72px] h-[72px] rounded-full border-2 border-[#E2DED4] bg-[#ECEDE4] flex items-center justify-center text-[22px] font-bold text-[#181917]"
                >
                  {getUserInitials(user)}
                </div>
              )}
            </div>
            <p className="text-[13.5px] font-bold text-[#181917] tracking-[-0.01em]">{displayName}</p>
            <p className="text-[10.5px] text-[#6C6D68] mt-0.5">{handle}</p>
          </div>

          {/* Tab nav */}
          <div className="bg-white border border-[#E2DED4] rounded-2xl p-2 flex flex-col gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = active === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActive(t.id)}
                  className={
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors " +
                    (isActive ? "bg-[#8E9E7F]/15" : "hover:bg-[#F7F5F0]")
                  }
                >
                  <div
                    className={
                      "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 " +
                      (isActive ? "bg-[#8E9E7F]" : "bg-[#F7F5F0]")
                    }
                  >
                    <Icon className={"h-3.5 w-3.5 " + (isActive ? "text-white" : "text-[#5F605B]")} />
                  </div>
                  <span className={"text-[12.5px] font-bold truncate " + (isActive ? "text-[#181917]" : "text-[#5F605B]")}>
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT MAIN */}
        <div className="bg-white border border-[#E2DED4] rounded-2xl overflow-hidden h-fit">
          <div className="flex items-center gap-3 px-4 md:px-5 py-3 md:py-4 border-b border-[#E2DED4]">
            <div className="w-7 h-7 rounded-lg bg-[#8E9E7F]/15 flex items-center justify-center shrink-0">
              <tab.icon className="h-3.5 w-3.5 text-[#5C6B52]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#181917] truncate">{tab.label}</p>
              <p className="text-[11px] text-[#6C6D68]">{tab.desc}</p>
            </div>
          </div>
          <div className="px-4 md:px-5 py-3 md:py-4">
            {active === "personal" && (
              loadingProfile ? (
                <div className="flex items-center gap-2.5 py-2 text-[12.5px] text-[#6C6D68]">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2DED4] border-t-[#8E9E7F]" />
                  Loading your profile…
                </div>
              ) : (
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
              )
            )}
            {active === "password" && <ProfilePasswordSection />}
            {active === "preferences" && (
              loadingProfile ? (
                <div className="flex items-center gap-2.5 py-2 text-[12.5px] text-[#6C6D68]">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2DED4] border-t-[#8E9E7F]" />
                  Loading your preferences…
                </div>
              ) : (
                <ProfileCouturePreferences
                  profile={profile}
                  profileError={profileError}
                  onSaved={handleProfileSaved}
                />
              )
            )}
            {active === "measurements" && (
              loadingProfile ? (
                <p className="py-2 text-[12.5px] text-[#6C6D68]">Loading your measurements…</p>
              ) : (
                <ProfileMeasurements
                  profile={profile}
                  profileError={profileError}
                  onSaved={handleProfileSaved}
                />
              )
            )}
          </div>
        </div>
      </div>
    </main>
  );
}