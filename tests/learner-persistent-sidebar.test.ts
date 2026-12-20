import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  LEARNER_NAV_PATHS,
  getLearnerInitials,
  isImmersiveLearnerRoute,
  isLearnerNavActive,
} from "../src/lib/learner-nav";

describe("Persistent Learner Sidebar & Shared Layout", () => {
  it("should highlight the correct active item for all 10 learner navigation routes", () => {
    const routes = [
      { pathname: "/app/dashboard", expectedHref: LEARNER_NAV_PATHS.dashboard },
      { pathname: "/app/learning/my-courses", expectedHref: LEARNER_NAV_PATHS.myCourses },
      { pathname: "/app/notifications", expectedHref: LEARNER_NAV_PATHS.notifications },
      { pathname: "/app/live-sessions", expectedHref: LEARNER_NAV_PATHS.liveClasses },
      { pathname: "/app/community", expectedHref: LEARNER_NAV_PATHS.community },
      { pathname: "/app/challenges", expectedHref: LEARNER_NAV_PATHS.challenge },
      { pathname: "/app/leaderboard", expectedHref: LEARNER_NAV_PATHS.leaderboard },
      { pathname: "/app/certificates", expectedHref: LEARNER_NAV_PATHS.certificates },
      { pathname: "/consultations", expectedHref: LEARNER_NAV_PATHS.mentorship },
      { pathname: "/app/settings", expectedHref: LEARNER_NAV_PATHS.settings },
    ];

    const allHrefs = Object.values(LEARNER_NAV_PATHS);

    for (const { pathname, expectedHref } of routes) {
      const matched = allHrefs.filter((href) => isLearnerNavActive(pathname, href));
      expect(matched).toEqual([expectedHref]);
    }
  });

  it("should resolve nested learner routes and prevent prefix collisions", () => {
    // Nested course player & quiz keep "My Courses" active
    expect(
      isLearnerNavActive("/app/learning/selenium-with-java-ai-masterclass", LEARNER_NAV_PATHS.myCourses)
    ).toBe(true);
    expect(
      isLearnerNavActive(
        "/app/learning/selenium-with-java-ai-masterclass/quiz/demo-quiz",
        LEARNER_NAV_PATHS.myCourses
      )
    ).toBe(true);

    // Nested settings/community/live-sessions routes
    expect(isLearnerNavActive("/app/settings/security", LEARNER_NAV_PATHS.settings)).toBe(true);
    expect(isLearnerNavActive("/app/community/thread-42", LEARNER_NAV_PATHS.community)).toBe(true);
    expect(isLearnerNavActive("/app/live-sessions/abc-123", LEARNER_NAV_PATHS.liveClasses)).toBe(true);

    // Segment boundary safety (no false partial prefix matches)
    expect(isLearnerNavActive("/app/community-archive", LEARNER_NAV_PATHS.community)).toBe(false);
    expect(isLearnerNavActive("/app/dashboard-stats", LEARNER_NAV_PATHS.dashboard)).toBe(false);
    expect(isLearnerNavActive("/app/settings", LEARNER_NAV_PATHS.dashboard)).toBe(false);
  });

  it("should identify immersive learning routes correctly", () => {
    expect(isImmersiveLearnerRoute("/app/learning/my-courses")).toBe(false);
    expect(isImmersiveLearnerRoute("/app/dashboard")).toBe(false);
    expect(isImmersiveLearnerRoute("/app/settings")).toBe(false);
    expect(isImmersiveLearnerRoute("/app/learning/selenium-with-java-ai-masterclass")).toBe(true);
    expect(isImmersiveLearnerRoute("/app/learning/selenium-with-java-ai-masterclass/quiz/demo-quiz")).toBe(true);
  });

  it("should compute clean avatar initials from learner full names", () => {
    expect(getLearnerInitials("Aarav Patel")).toBe("AP");
    expect(getLearnerInitials("Vikram")).toBe("VI");
    expect(getLearnerInitials("  Pooja   Kumari  Nair ")).toBe("PN");
    expect(getLearnerInitials("")).toBe("SD");
    expect(getLearnerInitials(null)).toBe("SD");
  });

  it("should enforce a single shared LearnerLayout at src/app/app/layout.tsx with no duplicates in child pages", () => {
    const appDir = path.resolve(process.cwd(), "src/app/app");
    const sharedLayoutPath = path.join(appDir, "layout.tsx");

    expect(fs.existsSync(sharedLayoutPath)).toBe(true);
    const layoutContent = fs.readFileSync(sharedLayoutPath, "utf8");
    expect(layoutContent).toContain("LearnerLayout");
    expect(layoutContent).toContain("getAuthenticatedLearnerShellData");
    expect(layoutContent).toContain("redirect(");

    const findTsxFiles = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...findTsxFiles(fullPath));
        } else if (entry.name.endsWith(".tsx") && fullPath !== sharedLayoutPath) {
          files.push(fullPath);
        }
      }
      return files;
    };

    const childPages = findTsxFiles(appDir);
    expect(childPages.length).toBeGreaterThanOrEqual(11);

    for (const pagePath of childPages) {
      const content = fs.readFileSync(pagePath, "utf8");
      expect(content, `${pagePath} should not directly wrap LearnerLayout`).not.toContain("LearnerLayout");
    }
  });

  it("should preserve role isolation between learner, instructor, and admin layouts", () => {
    const learnerLayoutContent = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/layout/learner-layout.tsx"),
      "utf8"
    );
    expect(learnerLayoutContent).not.toContain('"/admin/');
    expect(learnerLayoutContent).not.toContain('"/instructor/');

    expect(fs.existsSync(path.resolve(process.cwd(), "src/components/layout/instructor-layout.tsx"))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), "src/components/layout/admin-layout.tsx"))).toBe(true);
  });
});
