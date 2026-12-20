import React from "react";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { brandConfig } from "@/lib/brand";
import { CourseDetailView } from "@/components/domain/course-detail-view";

export const dynamic = "force-dynamic";

interface LearnerCourseDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({
  params,
}: LearnerCourseDetailPageProps): Promise<Metadata> {
  const course = await prisma.course.findUnique({
    where: { slug: params.slug },
    include: { category: true },
  });

  if (!course) {
    return { title: "Course Not Found | NGTA LMS" };
  }

  return {
    title: `${course.title} | ${brandConfig.shortName}`,
    description: course.subtitle || course.description.slice(0, 160),
  };
}

export default async function LearnerCourseDetailPage({
  params,
}: LearnerCourseDetailPageProps) {
  return (
    <CourseDetailView
      slug={params.slug}
      basePath="/app/courses"
      embedded
    />
  );
}
