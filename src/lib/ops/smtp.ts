import "server-only";

import nodemailer from "nodemailer";

export type MailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

export type SendMailInput = {
  to: string;
  subject: string;
  text: string;
  attachments?: MailAttachment[];
};

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.GMAIL_SMTP_USER?.trim() && process.env.GMAIL_SMTP_APP_PASSWORD?.trim(),
  );
}

function smtpUser(): string {
  return process.env.GMAIL_SMTP_USER!.trim();
}

function smtpFrom(): string {
  return process.env.GMAIL_SMTP_FROM?.trim() || smtpUser();
}

export async function sendMail(input: SendMailInput): Promise<void> {
  if (!isSmtpConfigured()) {
    throw new Error("Gmail SMTP is not configured");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: smtpUser(),
      pass: process.env.GMAIL_SMTP_APP_PASSWORD!.trim(),
    },
  });

  await transporter.sendMail({
    from: smtpFrom(),
    to: input.to,
    subject: input.subject,
    text: input.text,
    attachments: input.attachments?.map((file) => ({
      filename: file.filename,
      content: file.content,
      contentType: file.contentType ?? "application/pdf",
    })),
  });
}
