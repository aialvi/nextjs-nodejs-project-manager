import { Job, Worker } from "bullmq";
import nodemailer from "nodemailer";
import { createRedisClient, redisConfigSchema } from "@project-manager/shared/redis";
import { getEmailTemplate } from "../templates/email";
import type { NotificationJobData, InAppNotification } from "../types";

// Load Redis config
const redisConfig = redisConfigSchema.parse(process.env);

// Create Redis connection for BullMQ
const connection = {
  host: redisConfig.REDIS_HOST,
  port: redisConfig.REDIS_PORT,
  password: redisConfig.REDIS_PASSWORD || undefined,
};

// Create Nodemailer transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "localhost",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
});

// Create Redis client for in-app notifications
const redis = createRedisClient(redisConfig, { keyPrefix: "notifications:" });

/**
 * Send email notification
 */
async function sendEmailNotification(to: string, subject: string, html: string, text: string) {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"${process.env.APP_NAME || "Project Manager"}" <notifications@example.com>`,
      to,
      subject,
      html,
      text,
    });
    console.log(`[NotificationWorker] Email sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[NotificationWorker] Email failed:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

/**
 * Store in-app notification in Redis
 */
async function storeInAppNotification(userId: string, data: NotificationJobData): Promise<void> {
  const { notification } = data;

  const inAppNotification: InAppNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    userId,
    type: notification.type,
    title: getNotificationTitle(notification.type),
    message: getNotificationMessage(notification),
    read: false,
    createdAt: new Date().toISOString(),
    data: {
      taskId: "taskId" in notification ? notification.taskId : undefined,
      projectId: notification.projectId,
      commentId: "commentId" in notification ? notification.commentId : undefined,
    },
  };

  // Store in Redis list (last 100 notifications per user)
  const key = `user:${userId}:notifications`;
  await redis.lpush(key, JSON.stringify(inAppNotification));
  await redis.ltrim(key, 0, 99); // Keep only 100 most recent
  await redis.expire(key, 604800); // 7 days TTL

  console.log(`[NotificationWorker] In-app notification stored for user ${userId}`);
}

/**
 * Get notification title
 */
function getNotificationTitle(type: string): string {
  switch (type) {
    case "task_assigned":
      return "Task Assigned";
    case "task_completed":
      return "Task Completed";
    case "comment_added":
      return "New Comment";
    case "project_updated":
      return "Project Updated";
    default:
      return "Notification";
  }
}

/**
 * Get notification message
 */
function getNotificationMessage(data: NotificationJobData["notification"]): string {
  switch (data.type) {
    case "task_assigned":
      return `You have been assigned to "${data.taskTitle}"`;
    case "task_completed":
      return `"${data.taskTitle}" has been completed`;
    case "comment_added":
      return `New comment on "${data.taskTitle}"`;
    case "project_updated":
      return `"${data.projectName}" has been updated`;
    default:
      return "You have a new notification";
  }
}

/**
 * Get user email from Redis cache or database
 */
async function getUserEmail(userId: string): Promise<string | null> {
  // Try to get from cache first
  const cached = await redis.get(`user:${userId}:email`);
  if (cached) return cached;

  // TODO: Fetch from task-service database
  // For now, return null - the service should include email in job data
  return null;
}

/**
 * Process notification job
 */
export async function processNotificationJob(job: Job<NotificationJobData>) {
  const { notification, sendEmail, inApp } = job.data;

  console.log(`[NotificationWorker] Processing ${notification.type} notification for user ${notification.userId}`);

  const results: { email?: { success: boolean; messageId?: string; error?: string }; inApp?: boolean } = {};

  // Send email if requested
  if (sendEmail) {
    const email = await getUserEmail(notification.userId);
    if (email) {
      const template = getEmailTemplate(notification);
      const emailResult = await sendEmailNotification(email, template.subject, template.html, template.text);
      results.email = emailResult;
    } else {
      console.warn(`[NotificationWorker] No email found for user ${notification.userId}`);
      results.email = { success: false, error: "User email not found" };
    }
  }

  // Store in-app notification if requested
  if (inApp) {
    await storeInAppNotification(notification.userId, job.data);
    results.inApp = true;
  }

  return results;
}

/**
 * Create notification worker
 */
export function createNotificationWorker() {
  const worker = new Worker<NotificationJobData>(
    "notifications",
    async (job) => {
      return await processNotificationJob(job);
    },
    {
      connection,
      concurrency: parseInt(process.env.WORKER_CONCURRENCY || "5"),
    }
  );

  worker.on("completed", (job, result) => {
    console.log(`[NotificationWorker] Job ${job.id} completed:`, result);
  });

  worker.on("failed", (job, err) => {
    console.error(`[NotificationWorker] Job ${job?.id} failed:`, err.message);
  });

  worker.on("error", (err) => {
    console.error("[NotificationWorker] Worker error:", err);
  });

  return worker;
}
