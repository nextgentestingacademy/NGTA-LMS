import React from "react";

export function getCourseStatusBadgeClasses(status: string): string {
  const s = (status || "").toUpperCase();
  if (s === "PUBLISHED") {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (s === "REJECTED") {
    return "bg-red-100 text-red-800 border-red-200";
  }
  if (s === "REVIEW" || s === "REVISION_REQUESTED") {
    return "bg-amber-100 text-amber-800 border-amber-200";
  }
  if (s === "DRAFT") {
    return "bg-orange-100 text-orange-800 border-orange-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export const CourseStatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className = "",
}) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide ${getCourseStatusBadgeClasses(
        status
      )} ${className}`}
    >
      {status}
    </span>
  );
};
