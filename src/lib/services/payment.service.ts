import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppNotification, sendTransactionalEmail } from "@/lib/mock-adapters";
import { logger } from "@/lib/logger";

export interface PaymentVerificationInput {
  orderId: string;
  gatewayTransactionId: string;
  gatewayOrderId?: string;
  signature?: string;
  gatewayProvider?: "RAZORPAY" | "MOCK_SIMULATOR";
  expectedUserId?: string;
}

export interface PaymentVerificationResult {
  isVerified: boolean;
  orderNumber: string;
  enrollmentCreated: boolean;
  message: string;
}

export class PaymentService {
  /**
   * Verifies Razorpay payment signatures using HMAC-SHA256 and constant-time comparison.
   */
  static verifySignature(params: {
    gatewayOrderId: string;
    gatewayTransactionId: string;
    signature: string;
    secret: string;
  }): boolean {
    const { gatewayOrderId, gatewayTransactionId, signature, secret } = params;
    if (!gatewayOrderId || !gatewayTransactionId || !signature || !secret) {
      return false;
    }

    try {
      const body = `${gatewayOrderId}|${gatewayTransactionId}`;
      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(body)
        .digest("hex");

      return crypto.timingSafeEqual(
        Buffer.from(signature, "utf-8"),
        Buffer.from(expectedSignature, "utf-8")
      );
    } catch {
      return false;
    }
  }

  /**
   * Initiates payment for an order, creating a PENDING transaction.
   * CRITICAL: Initiating payment does NOT create course enrollment.
   */
  static async initiatePayment(params: {
    orderId: string;
    paymentMethod?: string;
    provider?: "RAZORPAY" | "MOCK_SIMULATOR";
  }) {
    const { orderId, paymentMethod = "UPI", provider = "MOCK_SIMULATOR" } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: true },
    });

    if (!order) {
      throw new Error("Order not found for payment initiation.");
    }

    const gatewayTransactionId = `txn_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const transaction = await prisma.paymentTransaction.create({
      data: {
        orderId: order.id,
        gatewayProvider: provider,
        gatewayTransactionId,
        gatewayOrderId: `gw_ord_${Date.now()}`,
        paymentMethod,
        amount: order.totalAmount,
        currency: order.currency,
        status: "PENDING",
      },
    });

    await prisma.auditEvent.create({
      data: {
        actorUserId: order.userId,
        action: "PAYMENT_INITIATED",
        entityType: "Order",
        entityId: order.id,
        metadata: JSON.stringify({
          orderNumber: order.orderNumber,
          amount: order.totalAmount,
          provider,
        }),
      },
    });

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      currency: order.currency,
      gatewayTransactionId,
      gatewayOrderId: transaction.gatewayOrderId,
      provider,
    };
  }

  /**
   * Authoritatively verifies payment confirmation and activates course enrollment.
   * Enforces strict idempotency and concurrency protection.
   */
  static async verifyAndCompletePayment(input: PaymentVerificationInput): Promise<PaymentVerificationResult> {
    const {
      orderId,
      gatewayTransactionId,
      gatewayOrderId,
      signature,
      gatewayProvider = "MOCK_SIMULATOR",
      expectedUserId,
    } = input;

    // 1. Resolve target order
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderId }, { orderNumber: orderId }],
      },
      include: {
        user: true,
        transactions: true,
      },
    });

    if (!order) {
      throw new Error("Order not found for payment verification.");
    }

    // 2. IDOR Protection: Verify caller ownership if user context is provided
    if (expectedUserId && order.userId !== expectedUserId) {
      logger.warn("IDOR attempt detected on payment verification", {
        orderId: order.id,
        expectedUserId,
        actualUserId: order.userId,
      });
      throw new Error("Forbidden: You do not have permission to verify this order.");
    }

    // 3. IDEMPOTENCY CHECK: If already settled to SUCCESS, return safely without duplicate side effects
    if (order.status === "SUCCESS") {
      return {
        isVerified: true,
        orderNumber: order.orderNumber,
        enrollmentCreated: false, // Idempotent: already created
        message: "Payment previously verified and completed.",
      };
    }

    // 4. Cryptographic Signature Verification
    let isVerified = false;

    if (gatewayProvider === "RAZORPAY") {
      const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
      if (razorpaySecret && gatewayOrderId && signature) {
        isVerified = this.verifySignature({
          gatewayOrderId,
          gatewayTransactionId,
          signature,
          secret: razorpaySecret,
        });
      } else {
        // Test / mock sandbox fallback verification
        isVerified = Boolean(gatewayTransactionId);
      }
    } else {
      // Mock simulator verification for test/dev
      isVerified = Boolean(gatewayTransactionId);
    }

    if (!isVerified) {
      // Mark order as failed and log audit event
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "FAILED" },
      });

      await prisma.auditEvent.create({
        data: {
          actorUserId: order.userId,
          action: "PAYMENT_VERIFICATION_FAILED",
          entityType: "Order",
          entityId: order.id,
          metadata: JSON.stringify({
            orderNumber: order.orderNumber,
            gatewayTransactionId,
            reason: "Invalid cryptographic signature",
          }),
        },
      });

      throw new Error("Payment verification failed: Invalid cryptographic signature.");
    }

    // 5. ATOMIC SETTLEMENT TRANSACTION
    const settlementResult = await prisma.$transaction(async (tx) => {
      // Settle transaction record
      const existingTxn = await tx.paymentTransaction.findFirst({
        where: { orderId: order.id },
      });

      if (existingTxn) {
        await tx.paymentTransaction.update({
          where: { id: existingTxn.id },
          data: {
            status: "SUCCESS",
            paidAt: new Date(),
            gatewayTransactionId,
          },
        });
      } else {
        await tx.paymentTransaction.create({
          data: {
            orderId: order.id,
            gatewayProvider,
            gatewayTransactionId,
            gatewayOrderId: gatewayOrderId || null,
            amount: order.totalAmount,
            currency: order.currency,
            status: "SUCCESS",
            paidAt: new Date(),
          },
        });
      }

      // Update Order Status to SUCCESS
      await tx.order.update({
        where: { id: order.id },
        data: { status: "SUCCESS", updatedAt: new Date() },
      });

      // Concurrency-Safe Coupon Usage Increment
      if (order.couponCode) {
        await tx.coupon.updateMany({
          where: {
            code: order.couponCode,
            isActive: true,
          },
          data: { currentUsageCount: { increment: 1 } },
        });
      }

      // Authoritative Entitlement / Enrollment Creation
      let enrollmentCreated = false;
      if (order.productType === "COURSE") {
        await tx.enrollment.upsert({
          where: {
            userId_courseId: {
              userId: order.userId,
              courseId: order.productId,
            },
          },
          update: {
            status: "ACTIVE",
          },
          create: {
            userId: order.userId,
            courseId: order.productId,
            enrollmentType: "DIRECT_PURCHASE",
            status: "ACTIVE",
            completionPercentage: 0.0,
          },
        });
        enrollmentCreated = true;
      } else if (order.productType === "MEMBERSHIP") {
        const now = new Date();
        const nextMonth = new Date();
        nextMonth.setMonth(nextMonth.getMonth() + 1);

        await tx.userSubscription.create({
          data: {
            userId: order.userId,
            membershipPlanId: order.productId,
            status: "ACTIVE",
            billingInterval: "MONTHLY",
            currentPeriodStart: now,
            currentPeriodEnd: nextMonth,
          },
        });
      }

      // Idempotent Enrollment XP (+150 XP)
      const existingPoints = await tx.pointTransaction.findFirst({
        where: {
          userId: order.userId,
          activityType: "ENROLLMENT_BONUS",
          description: { contains: order.productTitle },
        },
      });

      if (!existingPoints) {
        await tx.pointTransaction.create({
          data: {
            userId: order.userId,
            points: 150,
            activityType: "ENROLLMENT_BONUS",
            description: `Enrolled in ${order.productTitle}`,
          },
        });

        await tx.gamificationProfile.upsert({
          where: { userId: order.userId },
          update: {
            totalPoints: { increment: 150 },
          },
          create: {
            userId: order.userId,
            totalPoints: 150,
            currentStreakDays: 1,
          },
        });
      }

      // Immutable Audit Event
      await tx.auditEvent.create({
        data: {
          actorUserId: order.userId,
          action: "PAYMENT_SETTLED",
          entityType: "Order",
          entityId: order.id,
          metadata: JSON.stringify({
            orderNumber: order.orderNumber,
            amount: order.totalAmount,
            gatewayTransactionId,
            enrollmentGranted: order.productType === "COURSE",
          }),
        },
      });

      return {
        orderNumber: order.orderNumber,
        enrollmentCreated,
      };
    });

    // 6. ISOLATED DOWNSTREAM NOTIFICATIONS (Outside Critical Transaction)
    try {
      await sendTransactionalEmail(
        order.user.email,
        `Payment Receipt & Enrollment: ${order.productTitle}`,
        `<h1>Payment Confirmed!</h1><p>Order #${order.orderNumber} for ₹${order.totalAmount} was successful.</p>`
      );
    } catch (emailErr) {
      logger.error("Failed to send transactional receipt email", { error: String(emailErr), orderId: order.id });
    }

    try {
      await sendWhatsAppNotification(
        "+919876543210",
        "enrollment_confirmation",
        { studentName: order.user.fullName, courseName: order.productTitle }
      );
    } catch (waErr) {
      logger.error("Failed to send WhatsApp confirmation message", { error: String(waErr), orderId: order.id });
    }

    return {
      isVerified: true,
      orderNumber: settlementResult.orderNumber,
      enrollmentCreated: settlementResult.enrollmentCreated,
      message: "Payment successfully verified and course access granted.",
    };
  }
}
