import React from "react";
import { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LearnerLayout } from "@/components/layout/learner-layout";
import { CourseDetailView } from "@/components/domain/course-detail-view";
import { prisma } from "@/lib/prisma";
import { brandConfig } from "@/lib/brand";
import { getAuthenticatedLearnerShellData } from "@/lib/learner-session";
import { isStaffRole } from "@/lib/learner-nav";

export const dynamic = "force-dynamic";

interface CourseDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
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
    openGraph: {
      title: course.title,
      description: course.subtitle || course.description.slice(0, 160),
      images: course.thumbnailUrl ? [{ url: course.thumbnailUrl }] : [],
    },
  };
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const shellData = await getAuthenticatedLearnerShellData();
  const useLearnerShell = Boolean(shellData && !isStaffRole(shellData.user.roles));

  if (useLearnerShell && shellData) {
    return (
      <LearnerLayout
        initialUser={shellData.user}
        initialProfile={shellData.profile}
        initialUnreadCount={shellData.unreadNotifications}
      >
        <CourseDetailView slug={params.slug} basePath="/app/courses" embedded />
      </LearnerLayout>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900 selection:bg-brand-500 selection:text-white">
      <Navbar />
      <CourseDetailView slug={params.slug} basePath="/courses" />
      <Footer />
    </div>
  );
}
