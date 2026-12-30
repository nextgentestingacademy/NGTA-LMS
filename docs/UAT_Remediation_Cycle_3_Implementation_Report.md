# NGTA LMS — UAT Remediation Cycle 3 Implementation Report

**Date:** 2026-12-30

## Files Created
- `src/components/domain/free-preview-button.tsx` — Client modal HTML5 `<video>` player for `FREE PREVIEW` lessons with clear error handling when `videoUrl` is missing or unreadable.
- `tests/uat-cycle3.test.ts` — Static/unit regression tests for `Book Session` suppression, `FreePreviewButton`, and Consultation/Workshop `Save Draft` + `Submit for Review` + `Edit` controls.
- `tests/e2e/uat-cycle3.spec.ts` — Real Google Chrome Playwright E2E suite asserting **`0`** `Enroll in Masterclass Now`, **`0`** `Book Session`, and **`0`** `Enroll Now` (desktop + mobile) for Admin & Instructor, `FREE PREVIEW` modal player, Consultation & Workshop form buttons, and Learner regression.

## Files Updated
- `src/components/domain/instructor-card.tsx` — Added `hideBookingCta?: boolean` prop to suppress `Book Session`.
- `src/components/domain/course-detail-view.tsx` — Passed `hideBookingCta={isStaffViewer}` to `InstructorCard`, hid related-courses `CourseCard` section for staff (`!isStaffViewer`), and wired `FreePreviewButton` to every `isFreePreview` lesson.
- `src/app/api/v1/consultations/offerings/route.ts` — Added `UPDATE_DRAFT` action (owner/admin only, `DRAFT`/`REVISION_REQUESTED`/`REJECTED` only, preserves bookings).
- `src/app/instructor/consultations/page.tsx` — Added `openEdit` + `Edit` button + `Submit for Review` button directly in the creation/edit form and `Resubmit for Review` for `REJECTED`/`REVISION_REQUESTED`.
- `src/app/instructor/workshops/page.tsx` — Added `Submit for Review` directly in the creation/edit form and enabled `Edit` / `Resubmit for Review` on `REJECTED` rows.
