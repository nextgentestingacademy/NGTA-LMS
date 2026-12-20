import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  LEARNER_NAV_PATHS,
  isLearnerNavActive,
  isStaffRole,
} from "../src/lib/learner-nav";

describe("Explore More Courses — Authenticated Navigation & Layout Regression", () => {
  it("should route Explore More Courses and empty-state CTA to /app/courses", () => {
    const myCoursesPath = path.resolve(
      process.cwd(),
      "src/app/app/learning/my-courses/page.tsx"
    );
    const content = fs.readFileSync(myCoursesPath, "utf8");

    expect(content).toContain('href="/app/courses"');
    expect(content).not.toContain('href="/courses"');
    expect(content).not.toContain('href: "/courses"');
  });

  it("should keep My Courses active across /app/courses, /courses, details, and course checkout", () => {
    const activeCases = [
      "/app/courses",
      "/app/courses/selenium-with-java-ai-masterclass",
      "/courses",
      "/courses/selenium-with-java-ai-masterclass",
      "/checkout/course/course-123",
    ];

    for (const pathname of activeCases) {
      expect(
        isLearnerNavActive(pathname, LEARNER_NAV_PATHS.myCourses),
        `Expected My Courses active for ${pathname}`
      ).toBe(true);
    }

    expect(isLearnerNavActive("/app/courses", LEARNER_NAV_PATHS.dashboard)).toBe(false);
    expect(isLearnerNavActive("/app/courses-extra", LEARNER_NAV_PATHS.myCourses)).toBe(false);
  });

  it("should correctly isolate staff roles from learner-only shared shells", () => {
    expect(isStaffRole(["LEARNER"])).toBe(false);
    expect(isStaffRole(["CONTENT_MANAGER"])).toBe(false);
    expect(isStaffRole([])).toBe(false);
    expect(isStaffRole(["INSTRUCTOR"])).toBe(true);
    expect(isStaffRole(["ADMIN"])).toBe(true);
    expect(isStaffRole(["SUPER_ADMIN"])).toBe(true);
    expect(isStaffRole(["LEARNER", "INSTRUCTOR"])).toBe(true);
  });

  it("should reuse shared catalog, detail, and checkout views under both /app/* and public routes", () => {
    const appCatalog = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/app/courses/page.tsx"),
      "utf8"
    );
    expect(appCatalog).toContain("CourseCatalogView");
    expect(appCatalog).toContain('basePath="/app/courses"');
    expect(appCatalog).not.toContain("LearnerLayout");
    expect(appCatalog).not.toContain("<Navbar");

    const appDetail = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/app/courses/[slug]/page.tsx"),
      "utf8"
    );
    expect(appDetail).toContain("CourseDetailView");
    expect(appDetail).toContain('basePath="/app/courses"');
    expect(appDetail).not.toContain("LearnerLayout");
    expect(appDetail).not.toContain("<Navbar");

    const publicCatalog = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/courses/page.tsx"),
      "utf8"
    );
    expect(publicCatalog).toContain("CourseCatalogView");
    expect(publicCatalog).toContain("getAuthenticatedLearnerShellData");
    expect(publicCatalog).toContain("isStaffRole");

    const publicDetail = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/courses/[slug]/page.tsx"),
      "utf8"
    );
    expect(publicDetail).toContain("CourseDetailView");
    expect(publicDetail).toContain("getAuthenticatedLearnerShellData");
    expect(publicDetail).toContain("isStaffRole");

    const checkoutPage = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/checkout/[type]/[id]/page.tsx"),
      "utf8"
    );
    expect(checkoutPage).toContain("CheckoutView");
    expect(checkoutPage).toContain("getAuthenticatedLearnerShellData");
    expect(checkoutPage).toContain("isStaffRole");
  });

  it("should preserve parameterized basePath in CourseCard and CourseFilterSidebar", () => {
    const courseCard = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/domain/course-card.tsx"),
      "utf8"
    );
    expect(courseCard).toContain("basePath");
    expect(courseCard).toContain("`${basePath}/${slug}`");

    const filterSidebar = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/domain/course-filter-sidebar.tsx"),
      "utf8"
    );
    expect(filterSidebar).toContain("basePath");
    expect(filterSidebar).toContain("router.push(basePath)");
    expect(filterSidebar).not.toContain('router.push("/courses")');
  });
});
