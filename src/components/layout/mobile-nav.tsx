"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Trophy,
  Award,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LEARNER_NAV_PATHS, isLearnerNavActive } from "@/lib/learner-nav";

export const MobileNav: React.FC = () => {
  const pathname = usePathname();

  const navItems = [
    { href: LEARNER_NAV_PATHS.dashboard, label: "Dashboard", icon: LayoutDashboard },
    { href: LEARNER_NAV_PATHS.myCourses, label: "Courses", icon: BookOpen },
    { href: LEARNER_NAV_PATHS.challenge, label: "30D Habit", icon: Trophy },
    { href: LEARNER_NAV_PATHS.community, label: "Community", icon: Users },
    { href: LEARNER_NAV_PATHS.certificates, label: "Certificates", icon: Award },
  ];

  return (
    <nav
      aria-label="Learner quick navigation"
      className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-surface-border z-40 lg:hidden px-2 py-1.5 shadow-flyout"
    >
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = isLearnerNavActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors min-w-[56px] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                isActive
                  ? "text-brand-600 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Icon className={cn("w-5 h-5 mb-0.5", isActive ? "text-brand-600 stroke-[2.5]" : "text-slate-400")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
