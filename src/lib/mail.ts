import "server-only";
import nodemailer from "nodemailer";

export const mailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function sendMail(to: string, subject: string, html: string, text: string): Promise<{ sent: boolean; error?: string }> {
  if (!mailConfigured()) return { sent: false, error: "Email is not set up yet." };
  try {
    const port = Number(process.env.SMTP_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html, text });
    return { sent: true };
  } catch {
    return { sent: false, error: "The email could not be sent. Check the email settings." };
  }
}

export function inviteEmail(opts: { workspaceName: string; role: string; link: string }) {
  const { workspaceName, role, link } = opts;
  const subject = `You are invited to ${workspaceName} on Webnox Social`;
  const text = `You have been invited to ${workspaceName} on Webnox Social as ${role}.\n\nOpen this link to join (it works for 7 days and only for this email):\n${link}\n\nIf you did not expect this, you can ignore this email.`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0F172A">
  <h2 style="margin:0 0 8px">You are invited</h2>
  <p style="color:#475569;line-height:1.5">You have been invited to <b>${esc(workspaceName)}</b> on Webnox Social as <b>${esc(role)}</b>.</p>
  <p style="margin:24px 0"><a href="${esc(link)}" style="background:#4F46E5;color:#fff;text-decoration:none;padding:12px 20px;border-radius:12px;display:inline-block;font-weight:600">Open your workspace</a></p>
  <p style="color:#64748B;font-size:13px;line-height:1.5">The link works for 7 days and only for this email address. If you do not have an account yet, create one with this same email. If you did not expect this email, ignore it.</p>
  </div>`;
  return { subject, html, text };
}
