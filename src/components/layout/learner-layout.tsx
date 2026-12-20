"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  Video,
  Users,
  Award,
  Trophy,
  Flame,
  Zap,
  Calendar,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import {
  LEARNER_NAV_PATHS,
  getLearnerInitials,
  isImmersiveLearnerRoute,
  isLearnerNavActive,
} from "@/lib/learner-nav";
import type { LearnerShellProfile, LearnerShellUser } from "@/lib/learner-session";
import { MobileNav } from "./mobile-nav";

export const LEARNER_NAV_LINKS = [
  { href: LEARNER_NAV_PATHS.dashboard, label: "Dashboard", icon: LayoutDashboard },
  { href: LEARNER_NAV_PATHS.myCourses, label: "My Courses", icon: BookOpen },
  { href: LEARNER_NAV_PATHS.notifications, label: "Notifications", icon: Bell },
  { href: LEARNER_NAV_PATHS.liveClasses, label: "Live Classes", icon: Video },
  { href: LEARNER_NAV_PATHS.community, label: "Community", icon: Users },
  { href: LEARNER_NAV_PATHS.challenge, label: "30-Day Challenge", icon: Trophy },
  { href: LEARNER_NAV_PATHS.leaderboard, label: "Leaderboard", icon: Zap },
  { href: LEARNER_NAV_PATHS.certificates, label: "My Certificates", icon: Award },
  { href: LEARNER_NAV_PATHS.mentorship, label: "1-on-1 Mentorship", icon: Calendar },
  { href: LEARNER_NAV_PATHS.settings, label: "Settings & Profile", icon: Settings },
] as const;

export interface LearnerLayoutProps {
  children: React.ReactNode;
  initialUser?: LearnerShellUser | null;
  initialProfile?: LearnerShellProfile;
  initialUnreadCount?: number;
}

interface SidebarContentProps {
  pathname: string;
  profile: LearnerShellProfile;
  user: LearnerShellUser | null;
  initials: string;
  unreadCount: number;
  onNavigate?: () => void;
  onLogout: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
}

const LearnerSidebarContent: React.FC<SidebarContentProps> = ({
  pathname,
  profile,
  user,
  initials,
  unreadCount,
  onNavigate,
  onLogout,
  showCloseButton = false,
  onClose,
}) => {
  return (
    <div className="flex flex-col h-full bg-white text-left">
      {/* Logo & Brand Header */}
      <div className="p-4 pb-3 shrink-0 flex items-center justify-between gap-2 border-b border-transparent">
        <Link
          href={LEARNER_NAV_PATHS.dashboard}
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-2 py-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 min-w-0"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-subtle shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-heading text-sm font-extrabold text-slate-900 whitespace-nowrap">
              NGTA <span className="text-brand-600">STUDENT</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium truncate">Classroom Hub</span>
          </div>
        </Link>

        {showCloseButton && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation Links */}
      <nav
        aria-label="Learner navigation"
        className="flex-1 overflow-y-auto px-4 py-3 space-y-1"
      >
        {LEARNER_NAV_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive = isLearnerNavActive(pathname, item.href);
          const isNotifications = item.href === LEARNER_NAV_PATHS.notifications;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs border-l-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1 ${
                isActive
                  ? "bg-brand-50 text-brand-700 font-bold border-brand-600"
                  : "border-transparent font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-brand-600" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {isNotifications && unreadCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-brand-600 text-white text-[10px] font-bold shrink-0">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer: Streak, Profile & Logout */}
      <div className="p-4 pt-3 border-t border-surface-border space-y-2.5 shrink-0 bg-white">
        <div className="p-3 bg-brand-50/50 rounded-xl border border-brand-100 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-600 min-w-0">
              <Flame className="w-4 h-4 fill-current shrink-0" />
              <span className="truncate">{profile.currentStreakDays} Day Streak</span>
            </div>
          </div>
          <div className="flex">
            <Badge variant="brand" size="sm" className="max-w-full truncate">
              {profile.currentRankTitle}
            </Badge>
          </div>
        </div>

        <Link
          href={LEARNER_NAV_PATHS.settings}
          onClick={onNavigate}
          className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs border-2 border-brand-500 shrink-0">
            {initials}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-slate-900 truncate">
              {user?.fullName || "Learner"}
            </span>
            <span className="text-[10px] text-slate-500 truncate">
              {user?.email || "Student Account"}
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onLogout();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};

export const LearnerLayout: React.FC<LearnerLayoutProps> = ({
  children,
  initialUser = null,
  initialProfile,
  initialUnreadCount,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  const [user, setUser] = useState<LearnerShellUser | null>(initialUser);
  const [profile, setProfile] = useState<LearnerShellProfile>(
    initialProfile ?? {
      totalPoints: 0,
      currentStreakDays: 0,
      currentRankTitle: "Novice QA Tester",
    }
  );
  const [unreadCount, setUnreadCount] = useState<number>(initialUnreadCount ?? 0);

  // Sync server-provided initial props when shell renders on a new route context
  useEffect(() => {
    if (initialUser) setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    if (initialProfile) setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    if (typeof initialUnreadCount === "number") setUnreadCount(initialUnreadCount);
  }, [initialUnreadCount]);

  // Close mobile drawer automatically on route changes (e.g. back/forward navigation)
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Refresh dynamic user/gamification/notifications indicators
  useEffect(() => {
    let active = true;

    if (!initialUser) {
      fetch("/api/v1/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data?.success && data.data) {
            setUser({
              id: data.data.id,
              fullName: data.data.fullName,
              email: data.data.email,
              avatarUrl: data.data.avatarUrl ?? null,
              roles: data.data.roles ?? [],
            });
          }
        })
        .catch(() => {});
    }

    fetch("/api/v1/gamification/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && data.data?.profile) {
          setProfile(data.data.profile);
        }
      })
      .catch(() => {});

    fetch("/api/v1/notifications?unread=true")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && typeof data.data?.unreadCount === "number") {
          setUnreadCount(data.data.unreadCount);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [initialUser, pathname]);

  const handleLogout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      toast({ type: "info", title: "Logged Out", message: "You have been logged out safely" });
      router.push("/");
      router.refresh();
    } catch {
      toast({ type: "error", title: "Logout Failed", message: "Please try signing out again." });
    }
  };

  const initials = getLearnerInitials(user?.fullName);
  const firstName = user?.fullName?.trim().split(/\s+/)[0];
  const isImmersive = isImmersiveLearnerRoute(pathname);

  return (
    <div className="min-h-screen bg-surface-bg flex overflow-x-clip">
      {/* Persistent Desktop Left Sidebar */}
      <aside
        aria-label="Primary learner sidebar"
        className="w-60 xl:w-64 bg-white border-r border-surface-border hidden lg:flex flex-col sticky top-0 h-screen shrink-0"
      >
        <LearnerSidebarContent
          pathname={pathname}
          profile={profile}
          user={user}
          initials={initials}
          unreadCount={unreadCount}
          onLogout={handleLogout}
        />
      </aside>

      {/* Accessible Mobile & Tablet Navigation Drawer */}
      <Drawer
        id="learner-mobile-drawer"
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        position="left"
        size="sm"
        showHeader={false}
        bodyClassName="p-0 overflow-hidden"
        ariaLabel="Learner navigation menu"
        returnFocusRef={mobileMenuButtonRef}
      >
        <LearnerSidebarContent
          pathname={pathname}
          profile={profile}
          user={user}
          initials={initials}
          unreadCount={unreadCount}
          onNavigate={() => setIsMobileMenuOpen(false)}
          onLogout={handleLogout}
          showCloseButton
          onClose={() => setIsMobileMenuOpen(false)}
        />
      </Drawer>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Persistent Top Learner Application Bar */}
        <header className="h-16 border-b border-surface-border bg-white flex items-center justify-between gap-2 px-3 sm:px-6 lg:px-8 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Mobile / Tablet Hamburger Trigger */}
            <button
              ref={mobileMenuButtonRef}
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="learner-mobile-drawer"
              className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              href={LEARNER_NAV_PATHS.dashboard}
              className="lg:hidden flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
              aria-label="NGTA Student Dashboard"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
                <GraduationCap className="h-4 w-4" />
              </div>
            </Link>

            <span className="font-heading text-sm font-bold text-slate-800 hidden md:inline truncate">
              {firstName
                ? `Welcome back, ${firstName}! 🚀`
                : "Welcome back to NextGen Academy! 🚀"}
            </span>
          </div>

          {/* Gamification HUD & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Streak Counter */}
            <div
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 bg-amber-50 rounded-full border border-amber-200 text-amber-700 text-[11px] sm:text-xs font-bold shadow-subtle whitespace-nowrap"
              aria-label={`Current streak: ${profile.currentStreakDays} days`}
            >
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 fill-current shrink-0" />
              <span>
                {profile.currentStreakDays}
                <span className="hidden sm:inline"> Days</span>
                <span className="sm:hidden">d</span>
              </span>
            </div>

            {/* Points XP Counter */}
            <div
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 bg-brand-50 rounded-full border border-brand-200 text-brand-700 text-[11px] sm:text-xs font-bold shadow-subtle whitespace-nowrap"
              aria-label={`Experience points: ${profile.totalPoints} XP`}
            >
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-600 fill-current shrink-0" />
              <span>{profile.totalPoints} XP</span>
            </div>

            {/* Notification Bell */}
            <Link
              href={LEARNER_NAV_PATHS.notifications}
              className="h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-full text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors relative shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              title="Notifications"
              aria-label={
                unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : "Notifications"
              }
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-600 ring-2 ring-white" />
              )}
            </Link>

            {/* Profile Avatar */}
            <Link
              href={LEARNER_NAV_PATHS.settings}
              aria-label="Settings and Profile"
              title={user?.fullName || "Settings & Profile"}
              className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs border-2 border-brand-500 shrink-0 hover:bg-brand-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Scrollable Stage */}
        <main
          className={
            isImmersive
              ? "flex-1 min-w-0 w-full pb-20 lg:pb-0"
              : "flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl mx-auto w-full"
          }
        >
          {children}
        </main>

        {/* Mobile Bottom Quick Navigation */}
        <MobileNav />
      </div>
    </div>
  );
};
