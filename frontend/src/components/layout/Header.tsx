"use client";

import { useState, useRef, useEffect } from "react";
import { Bell, LogOut, User2, ChevronDown, CheckCheck, Menu } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useUIStore } from "@/store/sidebar.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";
import Link from "next/link";

const notifications = [
    {
        _id: "1",
        title: "Welcome to Dashboard",
        message: "Your account has been created successfully.",
        type: "approval",
        isRead: false,
        createdAt: new Date().toISOString(),
    },
    {
        _id: "2",
        title: "System Update",
        message: "New features have been added.",
        type: "system",
        isRead: true,
        createdAt: new Date().toISOString(),
    },
];

function getTagStyle(type: string) {
    const map: Record<string, string> = {
        approval: "bg-green-50 text-green-700",
        rejection: "bg-red-50 text-red-700",
        chat: "bg-blue-50 text-blue-700",
        system: "bg-stone-100 text-stone-500",
    };
    return map[type] ?? map.system;
}

function getDotColor(type: string) {
    const map: Record<string, string> = {
        approval: "bg-green-500",
        rejection: "bg-red-500",
        chat: "bg-blue-500",
        system: "bg-stone-400",
    };
    return map[type] ?? map.system;
}

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

export default function Header() {
    const [showNotifs, setShowNotifs] = useState(false);
    const [showUser, setShowUser] = useState(false);
    const notifRef = useRef<HTMLDivElement>(null);
    const userRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const router = useRouter();
    const { toggleSidebar } = useUIStore();
    const user = useAuthStore((state) => state.user);
    const signOut = useAuthStore((state) => state.signOut);
    const fullName = getUserDisplayName(user);
    const email = user?.email ?? "";
    const role = "User";

    async function handleLogout() {
        try {
            await signOut();
        } catch {
            useAuthStore.getState().clearAuth();
        } finally {
            router.replace("/sign-in");
        }
    }

    const unread = notifications.filter((n) => !n.isRead).length;

    const pageTitle =
        pathname
            ?.split("/")
            .filter(Boolean)
            .at(-1)
            ?.replace(/-/g, " ")
            ?.replace(/\b\w/g, (c) => c.toUpperCase()) ?? "Dashboard";

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (!notifRef.current?.contains(e.target as Node)) setShowNotifs(false);
            if (!userRef.current?.contains(e.target as Node)) setShowUser(false);
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    return (
        <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-stone-200 bg-white px-5">

            {/* Left */}
            <div className="flex items-center gap-2 text-sm">
                <button
                    onClick={toggleSidebar}
                    className="mr-1 flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 xl:hidden"
                >
                    <Menu size={16} />
                </button>
                <span className="text-stone-400">Modano Couture AI</span>
                <span className="text-stone-300">/</span>
                <span className="font-medium text-stone-800">{pageTitle}</span>
            </div>

            {/* Right */}
            <div className="flex items-center gap-1">

                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                    <button
                        onClick={() => { setShowNotifs((p) => !p); setShowUser(false); }}
                        className="relative flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800"
                    >
                        <Bell size={15} />
                        {unread > 0 && (
                            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500 ring-2 ring-white" />
                        )}
                    </button>

                    {showNotifs && (
                        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg shadow-stone-100">
                            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
                                <span className="text-[13px] font-semibold text-stone-800">Notifications</span>
                                <button className="flex items-center gap-1 text-[11.5px] font-medium text-stone-500 hover:text-stone-800">
                                    <CheckCheck size={12} />
                                    Mark all read
                                </button>
                            </div>

                            <ul className="max-h-80 divide-y divide-stone-50 overflow-y-auto">
                                {notifications.map((n) => (
                                    <li
                                        key={n._id}
                                        className={`flex cursor-pointer gap-3 px-4 py-3 hover:bg-stone-50 ${!n.isRead ? "bg-stone-50/60" : ""}`}
                                    >
                                        <span className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${getDotColor(n.type)}`} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="truncate text-[12.5px] font-medium text-stone-800">{n.title}</p>
                                                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${getTagStyle(n.type)}`}>
                                                    {n.type.charAt(0).toUpperCase() + n.type.slice(1)}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate text-[11.5px] text-stone-500">{n.message}</p>
                                            <p className="mt-1 text-[10.5px] text-stone-400">{timeAgo(n.createdAt)}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            <div className="cursor-pointer px-4 py-2.5 text-center text-[12px] font-medium text-stone-500 hover:text-stone-800">
                                View all
                            </div>
                        </div>
                    )}
                </div>

                <div className="mx-1 h-4 w-px bg-stone-200" />

                {/* User menu */}
                <div className="relative" ref={userRef}>
                    <button
                        onClick={() => { setShowUser((p) => !p); setShowNotifs(false); }}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-stone-100"
                    >
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-800 text-[10px] font-semibold text-white">
                            {getUserInitials(user)}
                        </div>
                        <div className="hidden text-left sm:block">
                            <p className="text-[13px] font-medium leading-none text-stone-800">{fullName}</p>
                            <p className="mt-0.5 text-[11px] leading-none text-stone-400">{role}</p>
                        </div>
                        <ChevronDown size={12} className="text-stone-400" />
                    </button>

                    {showUser && (
                        <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-lg shadow-stone-100">
                            <div className="px-2 py-2 text-[11px] text-stone-400">{email}</div>
                            <div className="my-1 h-px bg-stone-100" />
                            <Link
                                href="/profile"
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-stone-700 hover:bg-stone-100"
                            >
                                <User2 size={13} className="text-stone-400" />
                                View profile
                            </Link>

                            <div className="my-1 h-px bg-stone-100" />

                            <button
                                type="button"
                                onClick={() => { void handleLogout(); }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-red-500 hover:bg-red-50"
                            >
                                <LogOut size={13} />
                                Log out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}