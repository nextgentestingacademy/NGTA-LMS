export const LEARNER_NAV_PATHS = {
  dashboard: "/app/dashboard",
  myCourses: "/app/learning/my-courses",
  notifications: "/app/notifications",
  liveClasses: "/app/live-sessions",
  community: "/app/community",
  challenge: "/app/challenges",
  leaderboard: "/app/leaderboard",
  certificates: "/app/certificates",
  mentorship: "/consultations",
  settings: "/app/settings",
} as const;

/**
 * Determines whether a learner navigation item should be highlighted as active
 * for the given pathname, including nested routes.
 */
export function isLearnerNavActive(pathname: string | null | undefined, href: string): boolean {
  if (!pathname) return false;

  if (href === LEARNER_NAV_PATHS.dashboard) {
    return pathname === "/app/dashboard" || pathname === "/app";
  }

  if (href === LEARNER_NAV_PATHS.myCourses) {
    // Keep "My Courses" active on my-courses, nested course player/quiz routes,
    // authenticated/direct course catalogue & detail views, and course checkout.
    return (
      pathname === href ||
      pathname.startsWith("/app/learning/") ||
      pathname === "/app/courses" ||
      pathname.startsWith("/app/courses/") ||
      pathname === "/courses" ||
      pathname.startsWith("/courses/") ||
      pathname.startsWith("/checkout/course/")
    );
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Checks if a user's roles include staff privileges (admin or instructor)
 * whose layout should remain isolated from the learner-only shell on shared routes.
 */
export function isStaffRole(roles: string[] | null | undefined): boolean {
  if (!roles) return false;
  return roles.some((r) => r === "SUPER_ADMIN" || r === "ADMIN" || r === "INSTRUCTOR");
}

/**
 * Checks if the current route is an immersive learning view (course player or quiz)
 * where outer page padding should be omitted so the content fills the main stage cleanly.
 */
export function isImmersiveLearnerRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return /^\/app\/learning\/(?!my-courses(?:\/|$))[^/]+/.test(pathname);
}

/**
 * Extracts 1-2 uppercase initials from a learner's full name.
 */
export function getLearnerInitials(fullName?: string | null): string {
  const trimmed = fullName?.trim();
  if (!trimmed) return "SD";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
