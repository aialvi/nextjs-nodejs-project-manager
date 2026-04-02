import type { NotificationData, EmailContext } from "../types";

const APP_NAME = process.env.APP_NAME || "Project Manager";
const APP_URL = process.env.APP_URL || "http://localhost:3000";

/**
 * Generate email HTML template
 */
function generateEmailTemplate(context: {
  subject: string;
  previewText: string;
  content: string;
  ctaLink?: string;
  ctaText?: string;
}): string {
  const { subject, previewText, content, ctaLink, ctaText } = context;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { border-bottom: 1px solid #e5e7eb; padding-bottom: 20px; margin-bottom: 20px; }
    .logo { font-size: 24px; font-weight: bold; color: #3b82f6; }
    .content { margin-bottom: 20px; }
    .button { display: inline-block; padding: 12px 24px; background-color: #3b82f6; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; }
    .button:hover { background-color: #2563eb; }
    .footer { border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px; font-size: 14px; color: #6b7280; }
    .footer a { color: #3b82f6; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">${APP_NAME}</div>
    </div>
    <div class="content">
      ${content}
      ${ctaLink && ctaText ? `<p style="margin-top: 20px;"><a href="${ctaLink}" class="button">${ctaText}</a></p>` : ""}
    </div>
    <div class="footer">
      <p>You're receiving this email because you have an account in ${APP_NAME}.</p>
      <p><a href="${APP_URL}">Visit ${APP_NAME}</a></p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate task assigned email
 */
export function generateTaskAssignedEmail(data: NotificationData & { type: "task_assigned" }): {
  subject: string;
  html: string;
  text: string;
} {
  const content = `
    <p>A new task has been assigned to you:</p>
    <h2 style="color: #1f2937; margin-bottom: 10px;">${data.taskTitle}</h2>
    <p><strong>Project:</strong> ${data.projectName}</p>
    <p><strong>Assigned by:</strong> ${data.assignedBy}</p>
  `;

  return {
    subject: `Task Assigned: ${data.taskTitle}`,
    html: generateEmailTemplate({
      subject: `Task Assigned: ${data.taskTitle}`,
      previewText: `You have been assigned to a new task`,
      content,
      ctaLink: `${APP_URL}/projects/${data.projectId}`,
      ctaText: "View Task",
    }),
    text: `You have been assigned to task: ${data.taskTitle}\n\nProject: ${data.projectName}\n\nView task: ${APP_URL}/projects/${data.projectId}`,
  };
}

/**
 * Generate task completed email
 */
export function generateTaskCompletedEmail(data: NotificationData & { type: "task_completed" }): {
  subject: string;
  html: string;
  text: string;
} {
  const content = `
    <p>A task has been marked as complete:</p>
    <h2 style="color: #1f2937; margin-bottom: 10px;">${data.taskTitle}</h2>
    <p><strong>Project:</strong> ${data.projectName}</p>
    <p><strong>Completed by:</strong> ${data.completedBy}</p>
  `;

  return {
    subject: `Task Completed: ${data.taskTitle}`,
    html: generateEmailTemplate({
      subject: `Task Completed: ${data.taskTitle}`,
      previewText: `A task has been completed`,
      content,
      ctaLink: `${APP_URL}/projects/${data.projectId}`,
      ctaText: "View Task",
    }),
    text: `Task "${data.taskTitle}" has been completed by ${data.completedBy}\n\nProject: ${data.projectName}\n\nView task: ${APP_URL}/projects/${data.projectId}`,
  };
}

/**
 * Generate comment added email
 */
export function generateCommentAddedEmail(data: NotificationData & { type: "comment_added" }): {
  subject: string;
  html: string;
  text: string;
} {
  const content = `
    <p>A new comment has been added to a task:</p>
    <h2 style="color: #1f2937; margin-bottom: 10px;">${data.taskTitle}</h2>
    <p><strong>Commented by:</strong> ${data.commentedBy}</p>
    <div style="background: #f3f4f6; padding: 12px; border-radius: 6px; margin: 15px 0;">
      <p style="margin: 0;">${data.commentContent}</p>
    </div>
  `;

  return {
    subject: `New Comment on: ${data.taskTitle}`,
    html: generateEmailTemplate({
      subject: `New Comment on: ${data.taskTitle}`,
      previewText: `A new comment has been added`,
      content,
      ctaLink: `${APP_URL}/projects/${data.projectId}`,
      ctaText: "View Comment",
    }),
    text: `A new comment has been added to "${data.taskTitle}"\n\nBy: ${data.commentedBy}\n\nComment: ${data.commentContent}\n\nView: ${APP_URL}/projects/${data.projectId}`,
  };
}

/**
 * Generate project updated email
 */
export function generateProjectUpdatedEmail(data: NotificationData & { type: "project_updated" }): {
  subject: string;
  html: string;
  text: string;
} {
  const changesList = data.changes.map((c) => `<li>${c}</li>`).join("");

  const content = `
    <p>Project "${data.projectName}" has been updated:</p>
    <ul style="list-style: disc; padding-left: 20px; margin: 15px 0;">
      ${changesList}
    </ul>
    <p><strong>Updated by:</strong> ${data.updatedBy}</p>
  `;

  return {
    subject: `Project Updated: ${data.projectName}`,
    html: generateEmailTemplate({
      subject: `Project Updated: ${data.projectName}`,
      previewText: `Project has been updated`,
      content,
      ctaLink: `${APP_URL}/projects/${data.projectId}`,
      ctaText: "View Project",
    }),
    text: `Project "${data.projectName}" has been updated\n\nChanges:\n${data.changes.join("\n")}\n\nUpdated by: ${data.updatedBy}\n\nView: ${APP_URL}/projects/${data.projectId}`,
  };
}

/**
 * Get email template based on notification type
 */
export function getEmailTemplate(data: NotificationData) {
  switch (data.type) {
    case "task_assigned":
      return generateTaskAssignedEmail(data);
    case "task_completed":
      return generateTaskCompletedEmail(data);
    case "comment_added":
      return generateCommentAddedEmail(data);
    case "project_updated":
      return generateProjectUpdatedEmail(data);
    default:
      return {
        subject: "Notification",
        html: generateEmailTemplate({
          subject: "Notification",
          previewText: "You have a new notification",
          content: "<p>You have a new notification.</p>",
        }),
        text: "You have a new notification.",
      };
  }
}
