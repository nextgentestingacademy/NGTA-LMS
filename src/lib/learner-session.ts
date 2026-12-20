import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface LearnerShellUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  roles: string[];
}

export interface LearnerShellProfile {
  totalPoints: number;
  currentStreakDays: number;
  currentRankTitle: string;
}

export interface LearnerShellData {
  user: LearnerShellUser;
  profile: LearnerShellProfile;
  unreadNotifications: number;
}

/**
 * Loads authenticated learner metadata for the shared LearnerLayout shell.
 * Validates the signed JWT cookie and confirms the account exists and is active.
 */
export async function getAuthenticatedLearnerShellData(): Promise<LearnerShellData | null> {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("ngta_session")?.value;
  if (!sessionToken) return null;

  const payload = verifyToken(sessionToken);
  if (!payload?.userId) return null;

  try {
    const [user, unreadNotifications] = await Promise.all([
      prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          avatarUrl: true,
          roles: true,
          isActive: true,
          gamificationProfile: {
            select: {
              totalPoints: true,
              currentStreakDays: true,
              currentRankTitle: true,
            },
          },
        },
      }),
      prisma.notification.count({
        where: { userId: payload.userId, isRead: false },
      }),
    ]);

    if (!user || !user.isActive) return null;

    const roles = user.roles
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        roles,
      },
      profile: user.gamificationProfile ?? {
        totalPoints: 0,
        currentStreakDays: 0,
        currentRankTitle: "Novice QA Tester",
      },
      unreadNotifications,
    };
  } catch {
    return null;
  }
}
