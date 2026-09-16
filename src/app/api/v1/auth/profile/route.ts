import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, comparePassword, hashPassword, recordSecurityAudit } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ success: false, error: { message: "Unauthorized" } }, { status: 401 });
    }

    const payload = verifyToken(sessionCookie);
    if (!payload) {
      return NextResponse.json({ success: false, error: { message: "Invalid session" } }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        avatarUrl: true,
        bio: true,
        timezone: true,
        roles: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: { message: "User not found" } }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: { user } });
  } catch (error: any) {
    console.error("Get profile error:", error);
    return NextResponse.json({ success: false, error: { message: "Failed to fetch profile" } }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ success: false, error: { message: "Unauthorized" } }, { status: 401 });
    }

    const payload = verifyToken(sessionCookie);
    if (!payload) {
      return NextResponse.json({ success: false, error: { message: "Invalid session" } }, { status: 401 });
    }

    const body = await req.json();
    const { fullName, phoneNumber, bio, timezone, currentPassword, newPassword } = body;

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) {
      return NextResponse.json({ success: false, error: { message: "User not found" } }, { status: 404 });
    }

    const updateData: any = {};
    if (fullName) updateData.fullName = fullName.trim();
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;
    if (bio !== undefined) updateData.bio = bio;
    if (timezone) updateData.timezone = timezone;

    // Handle Password Change if requested
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { success: false, error: { message: "Current password is required to set a new password" } },
          { status: 400 }
        );
      }

      const isCurrentValid = await comparePassword(currentPassword, user.passwordHash);
      if (!isCurrentValid) {
        return NextResponse.json(
          { success: false, error: { message: "Current password is incorrect" } },
          { status: 400 }
        );
      }

      if (newPassword.length < 8) {
        return NextResponse.json(
          { success: false, error: { message: "New password must be at least 8 characters long" } },
          { status: 400 }
        );
      }

      updateData.passwordHash = await hashPassword(newPassword);

      await recordSecurityAudit({
        userId: user.id,
        action: "PASSWORD_CHANGED",
        entity: "User",
        actor: user.fullName,
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        avatarUrl: true,
        bio: true,
        timezone: true,
        roles: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: { user: updatedUser, message: "Profile updated successfully" },
    });
  } catch (error: any) {
    console.error("Update profile error:", error);
    return NextResponse.json({ success: false, error: { message: "Failed to update profile" } }, { status: 500 });
  }
}
