import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { SITE_CONFIG } from "@/config/site";

export const runtime = "nodejs";

const LOGO_CID = "jamparing-logo";
const LOGO_PATH = path.join(process.cwd(), "public/images/brands/logo-email.png");

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatTimestampWIB(): string {
  return (
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date()) + " WIB"
  );
}

function getMailConfig() {
  const host = process.env.MAIL_HOST || "smtp.gmail.com";
  const port = Number(process.env.MAIL_PORT || 465);
  const encryption = (process.env.MAIL_ENCRYPTION || (port === 465 ? "ssl" : "tls")).toLowerCase();
  const username = process.env.MAIL_USERNAME || "";
  const password = process.env.MAIL_PASSWORD || "";
  const fromAddress = process.env.MAIL_FROM_ADDRESS || username || "jmasagiapps@gmail.com";
  const fromName = process.env.MAIL_FROM_NAME || SITE_CONFIG.legalName;
  const toAddress = process.env.MAIL_TO_ADDRESS || SITE_CONFIG.email;

  return {
    host,
    port,
    secure: encryption === "ssl" || port === 465,
    username,
    password,
    fromAddress,
    fromName,
    toAddress,
  };
}

function buildContactEmailHtml(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
  hasLogo: boolean;
}): string {
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safeSubject = escapeHtml(params.subject);
  const safeMessage = escapeHtml(params.message).replace(/\n/g, "<br />");
  const replySubject = encodeURIComponent(`Re: ${params.subject}`);
  const timestamp = escapeHtml(formatTimestampWIB());

  const logoBlock = params.hasLogo
    ? `<img src="cid:${LOGO_CID}" alt="${escapeHtml(SITE_CONFIG.legalName)}" width="156" style="display:block;height:auto;border:0;" />`
    : `<span style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">${escapeHtml(SITE_CONFIG.legalName)}</span>`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeSubject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F2F3EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F2F3EE;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E2E5DC;border-top:4px solid #DC2626;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0F172A;padding:24px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" valign="middle">
                    ${logoBlock}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background-color:#1E293B;border:1px solid #334155;color:#E2E8F0;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:6px 10px;">
                      Website Inquiry
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Title Bar -->
          <tr>
            <td style="padding:28px 32px 16px;border-bottom:1px solid #EEF0EA;">
              <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#DC2626;">
                Formulir Kontak
              </p>
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:600;line-height:1.3;color:#0F172A;">
                ${safeSubject}
              </h1>
              <p style="margin:0;font-size:12px;color:#64748B;">
                Diterima pada ${timestamp}
              </p>
            </td>
          </tr>

          <!-- Sender Details -->
          <tr>
            <td style="padding:20px 32px 8px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;">
                <tr>
                  <td style="padding:14px 18px;border-bottom:1px solid #E2E8F0;width:110px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;color:#64748B;">
                    Pengirim
                  </td>
                  <td style="padding:14px 18px;border-bottom:1px solid #E2E8F0;font-size:14px;font-weight:600;color:#0F172A;">
                    ${safeName}
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 18px;width:110px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;color:#64748B;">
                    Email
                  </td>
                  <td style="padding:14px 18px;font-size:14px;">
                    <a href="mailto:${safeEmail}" style="color:#DC2626;font-weight:600;text-decoration:none;">
                      ${safeEmail}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Message Content -->
          <tr>
            <td style="padding:16px 32px 24px;">
              <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#64748B;">
                Isi Pesan
              </p>
              <div style="background-color:#FBFBFA;border:1px solid #E2E8F0;border-left:3px solid #DC2626;padding:18px 20px;font-size:15px;line-height:1.7;color:#1E293B;">
                ${safeMessage}
              </div>
            </td>
          </tr>

          <!-- Reply CTA -->
          <tr>
            <td style="padding:0 32px 32px;">
              <a href="mailto:${safeEmail}?subject=${replySubject}" style="display:inline-block;background-color:#0F172A;color:#FFFFFF;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;text-decoration:none;padding:13px 22px;">
                Balas Email Pengirim &rarr;
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E5DC;padding:20px 32px;">
              <p style="margin:0 0 4px;font-size:12px;font-weight:600;color:#0F172A;">
                ${escapeHtml(SITE_CONFIG.legalName)} &mdash; ${escapeHtml(SITE_CONFIG.tagline)}
              </p>
              <p style="margin:0 0 4px;font-size:12px;color:#64748B;">
                Bandung &bull; Cimahi &nbsp;|&nbsp; Telp: ${escapeHtml(SITE_CONFIG.phone)}
              </p>
              <p style="margin:0;font-size:11px;color:#94A3B8;">
                Email ini dikirim otomatis melalui formulir kontak website.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function POST(request: Request) {
  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || !email || !subject || !message) {
    return NextResponse.json(
      { success: false, message: "Semua kolom wajib diisi." },
      { status: 400 },
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { success: false, message: "Format alamat email tidak valid." },
      { status: 400 },
    );
  }

  const mailConfig = getMailConfig();

  if (!mailConfig.username || !mailConfig.password) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Konfigurasi SMTP belum lengkap. Isi MAIL_USERNAME dan MAIL_PASSWORD (App Password) di .env.local.",
      },
      { status: 500 },
    );
  }

  const transporter = nodemailer.createTransport({
    host: mailConfig.host,
    port: mailConfig.port,
    secure: mailConfig.secure,
    auth: {
      user: mailConfig.username,
      pass: mailConfig.password,
    },
  });

  const hasLogo = fs.existsSync(LOGO_PATH);

  try {
    await transporter.sendMail({
      from: `"${mailConfig.fromName}" <${mailConfig.fromAddress}>`,
      to: mailConfig.toAddress,
      replyTo: `"${name}" <${email}>`,
      subject: `[Website] ${subject}`,
      text: [
        `Pesan baru dari formulir kontak ${SITE_CONFIG.legalName}`,
        "",
        `Nama    : ${name}`,
        `Email   : ${email}`,
        `Subjek  : ${subject}`,
        "",
        "Isi Pesan:",
        message,
      ].join("\n"),
      html: buildContactEmailHtml({ name, email, subject, message, hasLogo }),
      attachments: hasLogo
        ? [
            {
              filename: "logo-jamparing-masagi.png",
              path: LOGO_PATH,
              cid: LOGO_CID,
            },
          ]
        : [],
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("SMTP sendMail error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengirim email melalui SMTP. Periksa kembali konfigurasi SMTP.",
      },
      { status: 500 },
    );
  }
}
