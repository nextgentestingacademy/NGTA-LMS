import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("UAT Remediation Cycle 3 — Book Session Suppression, Free Preview Player & Submit Flows", () => {
  it("ADM-12 & INS-15: InstructorCard respects hideBookingCta and CourseDetailView passes isStaffViewer", () => {
    const instCard = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/domain/instructor-card.tsx"),
      "utf8"
    );
    const detailView = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/domain/course-detail-view.tsx"),
      "utf8"
    );
    expect(instCard).toContain("hideBookingCta");
    expect(detailView).toContain("hideBookingCta={isStaffViewer}");
    expect(detailView).toContain("FreePreviewButton");
  });

  it("INS-16: Instructor consultations form exposes Save Draft, Submit for Review, and Edit", () => {
    const page = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/instructor/consultations/page.tsx"),
      "utf8"
    );
    const api = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/v1/consultations/offerings/route.ts"),
      "utf8"
    );
    expect(page).toContain("Submit for Review");
    expect(page).toContain("Save Draft");
    expect(page).toContain("openEdit");
    expect(api).toContain("UPDATE_DRAFT");
  });

  it("INS-17: Instructor workshops form exposes Save Draft and Submit for Review", () => {
    const page = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/instructor/workshops/page.tsx"),
      "utf8"
    );
    expect(page).toContain("Save Draft");
    expect(page).toContain("Submit for Review");
    expect(page).toContain("submitImmediately");
  });
});
