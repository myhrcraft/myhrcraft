import nodemailer from "nodemailer";

interface Attachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

interface Message {
  to: string;
  subject: string;
  text: string;
  attachments?: Attachment[];
}

const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    })
  : null;

/** Never throws: a mail outage must not fail a payment or a lead form. */
export async function sendEmail(message: Message): Promise<boolean> {
  if (!transport) {
    console.info(`[email:dev] to=${message.to} subject="${message.subject}"\n${message.text}`);
    return true;
  }
  try {
    await transport.sendMail({ from: process.env.EMAIL_FROM, ...message });
    return true;
  } catch (error) {
    console.error(`[email] failed to send "${message.subject}" to ${message.to}`, error);
    return false;
  }
}

export async function notifyTeam(subject: string, text: string) {
  if (process.env.TEAM_EMAIL) await sendEmail({ to: process.env.TEAM_EMAIL, subject, text });
}
