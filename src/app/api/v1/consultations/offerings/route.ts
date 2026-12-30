import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { hasAdminRole, hasInstructorRole } from "@/lib/super-admin";

export const dynamic = "force-dynamic";

const CreateOfferingSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(2000),
  mentoringOffer: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  yearsOfExperience: z.number().int().min(0).max(60).optional(),
  durationMinutes: z.number().int().min(15).max(240).default(45),
  breakMinutes: z.number().int().min(0).max(120).default(15),
  price: z.number().min(0).max(100000).default(0),
  isFree: z.boolean().default(true),
  maxBookingsPerDay: z.number().int().min(1).max(20).default(4),
  cancellationPolicy: z.string().trim().max(500).optional(),
  timezone: z.string().default("Asia/Kolkata"),
  availableFromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Available From Date must be YYYY-MM-DD").optional(),
  availableUntilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Available Until Date must be YYYY-MM-DD").optional().or(z.literal("")),
  days: z.array(z.number().int().min(0).max(6)).optional(),
  slots: z.array(z.string()).optional(),
});

const ActionOfferingSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["SUBMIT_REVIEW", "UPDATE_DRAFT", "APPROVE", "REVISE", "REJECT", "PUBLISH"]),
  reviewNotes: z.string().trim().max(2000).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  mentoringOffer: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  yearsOfExperience: z.number().int().min(0).max(60).optional(),
  durationMinutes: z.number().int().min(15).max(240).optional(),
  breakMinutes: z.number().int().min(0).max(120).optional(),
  price: z.number().min(0).max(100000).optional(),
  isFree: z.boolean().optional(),
  availableFromDate: z.string().optional(),
  availableUntilDate: z.string().optional().or(z.literal("")),
  days: z.array(z.number().int().min(0).max(6)).optional(),
  slots: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("ngta_session")?.value;
    const payload = token ? verifyToken(token) : null;
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "public";

    const isAdmin = payload ? hasAdminRole(payload.roles) : false;
    const isInstructor = payload ? hasInstructorRole(payload.roles) : false;

    if ((scope === "admin" && (!payload?.userId || !isAdmin)) || (scope === "instructor" && (!payload?.userId || !isInstructor))) {
      return NextResponse.json(
        { success: false, error: { message: "Forbidden" } },
        { status: payload?.userId ? 403 : 401 }
      );
    }

    const where =
      scope === "admin"
        ? { approvalStatus: { not: "DRAFT" } }
        : scope === "instructor" && payload?.userId
        ? isAdmin
          ? undefined
          : { instructorId: payload.userId }
        : { isActive: true, approvalStatus: { in: ["APPROVED", "PUBLISHED"] } };

    const offerings = await prisma.consultationOffering.findMany({
      where,
      include: {
        instructor: { select: { id: true, fullName: true, avatarUrl: true, professionalTitle: true, bio: true } },
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: offerings });
  } catch (error: unknown) {
    console.error("Offerings GET error:", error);
    return NextResponse.json({ success: false, error: { message: "Failed to fetch consultation offerings" } }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("ngta_session")?.value;
    if (!token) return NextResponse.json({ success: false, error: { message: "Authentication required" } }, { status: 401 });
    const payload = verifyToken(token);
    if (!payload?.userId || !hasInstructorRole(payload.roles)) {
      return NextResponse.json({ success: false, error: { message: "Instructor privileges required" } }, { status: 403 });
    }

    const body = await req.json();
    const parsed = CreateOfferingSchema.safeParse({
      ...body,
      durationMinutes: Number(body.durationMinutes ?? 45),
      price: Number(body.price ?? 0),
      isFree: body.isFree !== undefined ? Boolean(body.isFree) : Number(body.price ?? 0) === 0,
      maxBookingsPerDay: Number(body.maxBookingsPerDay ?? 4),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { message: parsed.error.issues[0]?.message || "Invalid offering payload" } },
        { status: 400 }
      );
    }

    const todayKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: parsed.data.timezone || "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    if (parsed.data.availableFromDate && parsed.data.availableFromDate < todayKey) {
      return NextResponse.json(
        { success: false, error: { message: "Available From Date cannot be in the past." } },
        { status: 400 }
      );
    }
    if (
      parsed.data.availableFromDate &&
      parsed.data.availableUntilDate &&
      parsed.data.availableUntilDate < parsed.data.availableFromDate
    ) {
      return NextResponse.json(
        { success: false, error: { message: "Available Until Date must be on or after Available From Date." } },
        { status: 400 }
      );
    }

    const availabilityJson = JSON.stringify({
      days: parsed.data.days?.length ? parsed.data.days : [1, 2, 3, 4, 5],
      slots: parsed.data.slots?.length ? parsed.data.slots : ["10:00", "11:00", "14:00", "16:00", "18:00"],
      availableFromDate: parsed.data.availableFromDate || todayKey,
      availableUntilDate: parsed.data.availableUntilDate || null,
      breakMinutes: parsed.data.breakMinutes ?? 15,
      mentoringOffer: parsed.data.mentoringOffer || parsed.data.description,
      skills: parsed.data.skills || [],
      yearsOfExperience: parsed.data.yearsOfExperience ?? null,
    });

    const created = await prisma.$transaction(async (tx) => {
      const offering = await tx.consultationOffering.create({
        data: {
          instructorId: payload.userId,
          title: parsed.data.title,
          description: parsed.data.description,
          durationMinutes: parsed.data.durationMinutes,
          price: parsed.data.isFree ? 0 : parsed.data.price,
          isFree: parsed.data.isFree,
          maxBookingsPerDay: parsed.data.maxBookingsPerDay,
          cancellationPolicy:
            parsed.data.cancellationPolicy || "Free cancellation up to 24 hours before the session.",
          timezone: parsed.data.timezone,
          availabilityJson,
          approvalStatus: "DRAFT",
        },
      });
      await tx.auditEvent.create({
        data: {
          actorUserId: payload.userId,
          action: "CONSULTATION_OFFERING_CREATED",
          entityType: "ConsultationOffering",
          entityId: offering.id,
          metadata: JSON.stringify({ title: offering.title }),
        },
      });
      return offering;
    });

    return NextResponse.json({ success: true, data: created, message: "Offering saved as DRAFT." }, { status: 201 });
  } catch (error: unknown) {
    console.error("Offering POST error:", error);
    return NextResponse.json({ success: false, error: { message: "Failed to create offering" } }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get("ngta_session")?.value;
    if (!token) return NextResponse.json({ success: false, error: { message: "Authentication required" } }, { status: 401 });
    const payload = verifyToken(token);
    if (!payload?.userId) return NextResponse.json({ success: false, error: { message: "Invalid session" } }, { status: 401 });

    const body = await req.json();
    const parsed = ActionOfferingSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: { message: "Invalid action payload" } }, { status: 400 });

    const existing = await prisma.consultationOffering.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return NextResponse.json({ success: false, error: { message: "Offering not found" } }, { status: 404 });

    const isAdmin = hasAdminRole(payload.roles);
    const isOwner = existing.instructorId === payload.userId;

    if (parsed.data.action === "UPDATE_DRAFT") {
      if (!isOwner && !isAdmin) return NextResponse.json({ success: false, error: { message: "Forbidden" } }, { status: 403 });
      if (!isAdmin && existing.approvalStatus !== "DRAFT" && existing.approvalStatus !== "REVISION_REQUESTED" && existing.approvalStatus !== "REJECTED") {
        return NextResponse.json(
          { success: false, error: { message: "Only DRAFT, REVISION_REQUESTED, or REJECTED offerings can be edited." } },
          { status: 409 }
        );
      }
      let prevMeta: Record<string, unknown> = {};
      try {
        prevMeta = JSON.parse(existing.availabilityJson || "{}");
      } catch {
        prevMeta = {};
      }
      const nextIsFree =
        parsed.data.isFree !== undefined
          ? parsed.data.isFree
          : parsed.data.price !== undefined
          ? parsed.data.price === 0
          : existing.isFree;
      const nextMeta = {
        ...prevMeta,
        ...(parsed.data.days ? { days: parsed.data.days } : {}),
        ...(parsed.data.slots ? { slots: parsed.data.slots } : {}),
        ...(parsed.data.availableFromDate !== undefined ? { availableFromDate: parsed.data.availableFromDate } : {}),
        ...(parsed.data.availableUntilDate !== undefined ? { availableUntilDate: parsed.data.availableUntilDate || null } : {}),
        ...(parsed.data.breakMinutes !== undefined ? { breakMinutes: parsed.data.breakMinutes } : {}),
        ...(parsed.data.mentoringOffer !== undefined ? { mentoringOffer: parsed.data.mentoringOffer } : {}),
        ...(parsed.data.skills !== undefined ? { skills: parsed.data.skills } : {}),
        ...(parsed.data.yearsOfExperience !== undefined ? { yearsOfExperience: parsed.data.yearsOfExperience } : {}),
      };
      const updated = await prisma.consultationOffering.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
          ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
          ...(parsed.data.durationMinutes !== undefined ? { durationMinutes: parsed.data.durationMinutes } : {}),
          ...(parsed.data.price !== undefined ? { price: nextIsFree ? 0 : parsed.data.price } : {}),
          isFree: nextIsFree,
          availabilityJson: JSON.stringify(nextMeta),
        },
      });
      return NextResponse.json({ success: true, data: updated, message: "Consultation offering updated." });
    }

    if (parsed.data.action === "SUBMIT_REVIEW") {
      if (!isOwner && !isAdmin) return NextResponse.json({ success: false, error: { message: "Forbidden" } }, { status: 403 });
      const updated = await prisma.consultationOffering.update({
        where: { id: existing.id },
        data: { approvalStatus: "REVIEW", reviewNotes: null },
      });
      return NextResponse.json({ success: true, data: updated, message: "Offering submitted for admin review." });
    }

    if (!isAdmin) {
      return NextResponse.json({ success: false, error: { message: "Forbidden: Admin privileges required." } }, { status: 403 });
    }

    if (
      (parsed.data.action === "REVISE" || parsed.data.action === "REJECT") &&
      (!parsed.data.reviewNotes || parsed.data.reviewNotes.length < 5)
    ) {
      return NextResponse.json({ success: false, error: { message: "Mandatory review comments required." } }, { status: 400 });
    }

    const nextStatus =
      parsed.data.action === "APPROVE"
        ? "PUBLISHED"
        : parsed.data.action === "REVISE"
        ? "REVISION_REQUESTED"
        : parsed.data.action === "REJECT"
        ? "REJECTED"
        : "PUBLISHED";

    const updated = await prisma.$transaction(async (tx) => {
      const off = await tx.consultationOffering.update({
        where: { id: existing.id },
        data: {
          approvalStatus: nextStatus,
          reviewNotes: parsed.data.reviewNotes ?? existing.reviewNotes,
          reviewedByUserId: payload.userId,
          reviewedAt: new Date(),
        },
      });
      await tx.notification.create({
        data: {
          userId: existing.instructorId,
          title: `Consultation Offering ${nextStatus}: ${existing.title}`,
          message: parsed.data.reviewNotes || `Status changed to ${nextStatus}.`,
          type: nextStatus === "REJECTED" || nextStatus === "REVISION_REQUESTED" ? "WARNING" : "SUCCESS",
          category: "CONSULTATIONS",
          deliveryStatus: "DELIVERED",
          actionUrl: "/instructor/consultations",
        },
      });
      await tx.auditEvent.create({
        data: {
          actorUserId: payload.userId,
          action: `CONSULTATION_OFFERING_${nextStatus}`,
          entityType: "ConsultationOffering",
          entityId: existing.id,
          metadata: JSON.stringify({ notes: parsed.data.reviewNotes || null }),
        },
      });
      return off;
    });

    return NextResponse.json({ success: true, data: updated, message: `Offering marked ${nextStatus}.` });
  } catch (error: unknown) {
    console.error("Offering PATCH error:", error);
    return NextResponse.json({ success: false, error: { message: "Failed to update offering" } }, { status: 500 });
  }
}
