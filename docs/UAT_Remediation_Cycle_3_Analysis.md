# NGTA LMS — UAT Remediation Cycle 3 Analysis

**Date:** 2026-12-30
**Database:** PostgreSQL 16.16 (`ngta_lms_dev` & `ngta_lms_validation`)

## Exact Root Causes Found (Why Cycle 2 Didn't Fix Them)

| Defect | True Root Cause Discovered in Cycle 3 | Exact Fix |
| --- | --- | --- |
| **ADM-12 & INS-15 (`Book Session` still visible)** | `src/components/domain/instructor-card.tsx` rendered `<Link href="/checkout/consultation/${id}"><Button>Book Session</Button></Link>` unconditionally without checking staff role. | Added `hideBookingCta?: boolean` to `InstructorCard` and passed `hideBookingCta={isStaffViewer}` from `CourseDetailView`. |
| **ADM-12 & INS-15 (`Enroll Now` x3 still visible)** | Real Chrome Playwright caught 3 `Enroll Now` buttons inside the related `<CourseCard />` section ("You May Also Be Interested In") at the bottom of `CourseDetailView` (which also linked to `/admin/courses/<slug>` 404). | Hidden the related-courses section when `isStaffViewer === true` (`!isStaffViewer && relatedCourses.length > 0`). |
| **ADM-12 & INS-15 (`Free Preview` & trailer not playing)** | 1) `CourseDetailView` rendered `<Badge>FREE PREVIEW</Badge>` with **no `<video>` player or click handler**. 2) Six of eight courses in `ngta_lms_dev` have `trailerVideoUrl: null`. 3) Stale server process (`PID 1764`) was serving an outdated `.next` build on port `3000`. | Created `src/components/domain/free-preview-button.tsx` modal HTML5 `<video>` player with clear error states, wired it to every `isFreePreview` lesson, and rebuilt/restarted port `3000` cleanly. |
| **INS-16 (Consultation Submit/Edit workflow)** | The Create Offering form only had `Save Draft` (no `Submit for Review`), and existing `DRAFT`/`REJECTED` offerings had no `Edit` button. | Added `UPDATE_DRAFT` in `PATCH /api/v1/consultations/offerings` plus **Edit**, **Save Draft**, and **Submit for Review** right inside `src/app/instructor/consultations/page.tsx`. |
| **INS-17 (Workshop Submit for Review workflow)** | The Create Workshop form only had `Save Draft` (no `Submit for Review`), and `REJECTED` rows lacked `Edit` / `Resubmit for Review`. | Added **Submit for Review** right inside the Create/Edit Workshop form and enabled **Edit** / **Resubmit for Review** on `REJECTED` rows in `src/app/instructor/workshops/page.tsx`. |
