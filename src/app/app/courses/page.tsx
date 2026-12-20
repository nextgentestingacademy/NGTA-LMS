import React from "react";
import {
  CourseCatalogView,
  type CourseCatalogSearchParams,
} from "@/components/domain/course-catalog-view";

export const dynamic = "force-dynamic";

interface LearnerCoursesPageProps {
  searchParams: CourseCatalogSearchParams;
}

export default async function LearnerCoursesPage({ searchParams }: LearnerCoursesPageProps) {
  return (
    <CourseCatalogView
      searchParams={searchParams}
      basePath="/app/courses"
      embedded
    />
  );
}
