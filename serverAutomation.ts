import crypto from "crypto";
import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";

export type BookingCategory = "promocion" | "trabajo_sin_promocion";
export type DeliveryStatus = "enviado" | "pendiente_config" | "error";

export interface BookingAlertPayload {
  refCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  company: string;
  projectType: string;
  modality: "videollamada" | "llamada" | "presencial";
  dateIso: string;
  timeSlot: string;
  timeLabel: string;
  bookingCategory: BookingCategory;
  promoCode: string;
  promoTitle: string;
  notes: string;
  originSource: string;
  deviceType: string;
  lang?: "es" | "en";
  createdAtIso?: string;
}

export interface ChannelResult {
  status: DeliveryStatus;
  detail: string;
}

export interface DigestRunRecord {
  id: string;
  dateIso: string;
  timeExecuted: string;
  timezone: string;
  totalMeetings: number;
  promoCount: number;
  standardCount: number;
  email: ChannelResult;
  whatsapp: ChannelResult;
  summaryText: string;
  recipientEmail: string;
  recipientWhatsapp: string;
  syncedToFirestore?: boolean;
}

export interface RuntimeAutomationConfig {
  enabled: boolean;
  dailySummaryEnabled: boolean;
  dailySummaryTime: string;
  timezone: string;
  notifyEmail: string;
  notifyWhatsapp: string;
}

const ADMIN_EMAIL = "bermanlopezparrales@gmail.com";

let runtimeConfig: RuntimeAutomationConfig = {
  enabled: true,
  dailySummaryEnabled: true,
  dailySummaryTime: /^\d{2}:\d{2}$/.test(process.env.DAILY_SUMMARY_TIME || "")
    ? String(process.env.DAILY_SUMMARY_TIME)
    : "17:00",
  timezone: process.env.DAILY_SUMMARY_TIMEZONE?.trim() || "America/Costa_Rica",
  notifyEmail: process.env.NOTIFY_OWNER_EMAIL?.trim() || ADMIN_EMAIL,
  notifyWhatsapp:
    (process.env.NOTIFY_OWNER_WHATSAPP || "50670255586").replace(/\D/g, "") ||
    "50670255586",
};

const trackedBookings: BookingAlertPayload[] = [];
const digestHistory: DigestRunRecord[] = [];
const ipHits = new Map<string, number[]>();
let lastDailyRunDateIso = "";
let schedulerTimer: NodeJS.Timeout | null = null;

function getFirebaseWebApiKey(): string | null {
  try {
    const cfgPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (!fs.existsSync(cfgPath)) return null;
    const raw = fs.readFileSync(cfgPath, "utf8");
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return typeof parsed.apiKey === "string" && parsed.apiKey.length > 10
      ? parsed.apiKey
      : null;
  } catch {
    return null;
  }
}

export function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function checkRateLimit(ip: string, maxRequests = 8, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const prev = (ipHits.get(ip) || []).filter((t) => now - t < windowMs);
  if (prev.length >= maxRequests) {
    ipHits.set(ip, prev);
    return false;
  }
  prev.push(now);
  ipHits.set(ip, prev);
  return true;
}

export function safeCompareSecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function verifyAdminRequest(
  authHeader?: string
): Promise<{ authorized: boolean; email?: string; reason?: string }> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { authorized: false, reason: "Token de autorización requerido." };
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return { authorized: false, reason: "Token vacío." };
  }

  const cronSecret = process.env.AUTOMATION_CRON_SECRET?.trim() || "";
  if (cronSecret && safeCompareSecret(token, cronSecret)) {
    return { authorized: true, email: "cron-scheduler" };
  }

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    return { authorized: false, reason: "Configuración de Firebase no disponible en el servidor." };
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!resp.ok) {
      return { authorized: false, reason: "Sesión inválida o expirada." };
    }
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (
      user?.email &&
      user.emailVerified === true &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    ) {
      return { authorized: true, email: user.email };
    }
    return { authorized: false, reason: "Solo el propietario/administrador tiene acceso." };
  } catch {
    return { authorized: false, reason: "Error al verificar sesión con Firebase." };
  }
}

export function getChannelStatus() {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
  const hasMetaWa = Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
  const hasTwilioWa = Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_WHATSAPP_FROM?.trim()
  );

  return {
    emailConfigured: hasResend || hasSmtp,
    emailProvider: hasResend ? "Resend API" : hasSmtp ? "SMTP / Gmail" : "No configurado",
    whatsappConfigured: hasMetaWa || hasTwilioWa,
    whatsappProvider: hasMetaWa
      ? "Meta WhatsApp Cloud API"
      : hasTwilioWa
        ? "Twilio WhatsApp"
        : "No configurado",
    cronSecretConfigured: Boolean(process.env.AUTOMATION_CRON_SECRET?.trim()),
    config: { ...runtimeConfig },
    lastDailyRunDateIso,
    trackedTodayCount: trackedBookings.length,
    digestHistory: digestHistory.slice(0, 15),
  };
}

export function updateRuntimeConfig(next: Partial<RuntimeAutomationConfig>): RuntimeAutomationConfig {
  if (typeof next.enabled === "boolean") runtimeConfig.enabled = next.enabled;
  if (typeof next.dailySummaryEnabled === "boolean") {
    runtimeConfig.dailySummaryEnabled = next.dailySummaryEnabled;
  }
  if (
    typeof next.dailySummaryTime === "string" &&
    /^[0-2]\d:[0-5]\d$/.test(next.dailySummaryTime)
  ) {
    runtimeConfig.dailySummaryTime = next.dailySummaryTime;
  }
  if (typeof next.timezone === "string" && next.timezone.trim().length >= 3) {
    try {
      Intl.DateTimeFormat("es-CR", { timeZone: next.timezone.trim() });
      runtimeConfig.timezone = next.timezone.trim();
    } catch {
      // ignore invalid timezone
    }
  }
  if (
    typeof next.notifyEmail === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.notifyEmail.trim())
  ) {
    runtimeConfig.notifyEmail = next.notifyEmail.trim().slice(0, 160);
  }
  if (typeof next.notifyWhatsapp === "string") {
    const digits = next.notifyWhatsapp.replace(/\D/g, "").slice(0, 24);
    if (digits.length >= 8) runtimeConfig.notifyWhatsapp = digits;
  }
  return { ...runtimeConfig };
}

export function getLocalNowParts(timezone: string): { dateIso: string; hhmm: string } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date());
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const hh = pick("hour") === "24" ? "00" : pick("hour");
  return {
    dateIso: `${pick("year")}-${pick("month")}-${pick("day")}`,
    hhmm: `${hh}:${pick("minute")}`,
  };
}

export function categoryLabel(category: BookingCategory): string {
  return category === "promocion" ? "PROMOCIÓN" : "TRABAJO SIN PROMOCIÓN";
}

function modalityLabelEs(m: BookingAlertPayload["modality"]): string {
  if (m === "videollamada") return "Videollamada (Google Meet / Zoom)";
  if (m === "llamada") return "Llamada / WhatsApp";
  return "Presencial (Guanacaste)";
}

export async function sendEmailNotification(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<ChannelResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const from =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        "Berman Estudio Digital <onboarding@resend.dev>";
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        return {
          status: "error",
          detail: `Resend HTTP ${resp.status}: ${errText.slice(0, 140)}`,
        };
      }
      const data = (await resp.json()) as { id?: string };
      return {
        status: "enviado",
        detail: `Resend OK (${data.id || "sin id"})`,
      };
    } catch (err) {
      return {
        status: "error",
        detail: `Error Resend: ${(err instanceof Error ? err.message : String(err)).slice(0, 140)}`,
      };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT) || 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM?.trim() || smtpUser,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });
      return {
        status: "enviado",
        detail: `SMTP OK (${info.messageId || "enviado"})`,
      };
    } catch (err) {
      return {
        status: "error",
        detail: `Error SMTP: ${(err instanceof Error ? err.message : String(err)).slice(0, 140)}`,
      };
    }
  }

  return {
    status: "pendiente_config",
    detail: "Configura RESEND_API_KEY o SMTP_HOST/SMTP_USER/SMTP_PASS en Secrets.",
  };
}

export async function sendWhatsAppNotification(params: {
  toDigits: string;
  body: string;
}): Promise<ChannelResult> {
  const cleanTo = params.toDigits.replace(/\D/g, "");
  const metaToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (metaToken && metaPhoneId) {
    try {
      const resp = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(metaPhoneId)}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${metaToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: cleanTo,
            type: "text",
            text: { preview_url: false, body: params.body.slice(0, 1024) },
          }),
        }
      );
      if (!resp.ok) {
        const errText = await resp.text();
        return {
          status: "error",
          detail: `Meta WA HTTP ${resp.status}: ${errText.slice(0, 140)}`,
        };
      }
      const data = (await resp.json()) as { messages?: Array<{ id?: string }> };
      return {
        status: "enviado",
        detail: `Meta WA OK (${data.messages?.[0]?.id || "enviado"})`,
      };
    } catch (err) {
      return {
        status: "error",
        detail: `Error Meta WA: ${(err instanceof Error ? err.message : String(err)).slice(0, 140)}`,
      };
    }
  }

  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const fromVal = twilioFrom.startsWith("whatsapp:")
        ? twilioFrom
        : `whatsapp:+${twilioFrom.replace(/\D/g, "")}`;
      const toVal = `whatsapp:+${cleanTo}`;
      const basicAuth = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
      const form = new URLSearchParams({
        From: fromVal,
        To: toVal,
        Body: params.body.slice(0, 1500),
      });
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${basicAuth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );
      if (!resp.ok) {
        const errText = await resp.text();
        return {
          status: "error",
          detail: `Twilio WA HTTP ${resp.status}: ${errText.slice(0, 140)}`,
        };
      }
      const data = (await resp.json()) as { sid?: string };
      return {
        status: "enviado",
        detail: `Twilio WA OK (${data.sid || "enviado"})`,
      };
    } catch (err) {
      return {
        status: "error",
        detail: `Error Twilio WA: ${(err instanceof Error ? err.message : String(err)).slice(0, 140)}`,
      };
    }
  }

  return {
    status: "pendiente_config",
    detail: "Configura Meta WhatsApp Cloud API o Twilio WhatsApp en Secrets.",
  };
}

export function buildBookingNotificationContent(booking: BookingAlertPayload) {
  const catText = categoryLabel(booking.bookingCategory);
  const badgeColor = booking.bookingCategory === "promocion" ? "#B45309" : "#1D4ED8";
  const badgeBg = booking.bookingCategory === "promocion" ? "#FEF3C7" : "#DBEAFE";
  const modText = modalityLabelEs(booking.modality);

  const subject = `[${catText}] Nueva reunión ${booking.refCode} — ${booking.clientName}`;
  const textLines = [
    `Nueva reunión agendada (${booking.refCode})`,
    `Clasificación: ${catText}`,
    booking.bookingCategory === "promocion" && booking.promoCode
      ? `Código promo: ${booking.promoCode}${booking.promoTitle ? ` (${booking.promoTitle})` : ""}`
      : "",
    `Cliente: ${booking.clientName}${booking.company ? ` · ${booking.company}` : ""}`,
    `Correo: ${booking.clientEmail}`,
    `Teléfono/WA: ${booking.clientPhone || "No indicado"}`,
    `Fecha y hora: ${booking.dateIso} · ${booking.timeLabel} (Costa Rica)`,
    `Modalidad: ${modText}`,
    `Proyecto: ${booking.projectType}`,
    `Origen: ${booking.originSource} (${booking.deviceType})`,
    booking.notes ? `Notas: ${booking.notes}` : "",
  ].filter(Boolean);

  const text = textLines.join("\n");
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#F6F8FB;padding:24px;color:#0F172A;">
      <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;padding:24px;">
        <div style="display:inline-block;padding:4px 10px;border-radius:6px;background:${badgeBg};color:${badgeColor};font-size:11px;font-weight:700;letter-spacing:.04em;">
          ${escapeHtml(catText)}
        </div>
        <h2 style="margin:12px 0 6px;font-size:20px;color:#0B1220;">Nueva reunión agendada · ${escapeHtml(booking.refCode)}</h2>
        <p style="margin:0 0 18px;font-size:13px;color:#475569;">Berman Estudio Digital — Notificación automática</p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr><td style="padding:6px 0;color:#64748B;">Cliente</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(booking.clientName)}${booking.company ? ` · ${escapeHtml(booking.company)}` : ""}</td></tr>
          <tr><td style="padding:6px 0;color:#64748B;">Correo</td><td style="padding:6px 0;">${escapeHtml(booking.clientEmail)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748B;">Teléfono / WA</td><td style="padding:6px 0;">${escapeHtml(booking.clientPhone || "No indicado")}</td></tr>
          <tr><td style="padding:6px 0;color:#64748B;">Fecha y hora</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(booking.dateIso)} · ${escapeHtml(booking.timeLabel)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748B;">Modalidad</td><td style="padding:6px 0;">${escapeHtml(modText)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748B;">Proyecto</td><td style="padding:6px 0;">${escapeHtml(booking.projectType)}</td></tr>
          ${booking.bookingCategory === "promocion" && booking.promoCode ? `<tr><td style="padding:6px 0;color:#64748B;">Promoción</td><td style="padding:6px 0;color:#B45309;font-weight:600;">${escapeHtml(booking.promoCode)} — ${escapeHtml(booking.promoTitle)}</td></tr>` : ""}
          <tr><td style="padding:6px 0;color:#64748B;">Origen</td><td style="padding:6px 0;">${escapeHtml(booking.originSource)} (${escapeHtml(booking.deviceType)})</td></tr>
          ${booking.notes ? `<tr><td style="padding:6px 0;color:#64748B;vertical-align:top;">Notas</td><td style="padding:6px 0;">${escapeHtml(booking.notes)}</td></tr>` : ""}
        </table>
      </div>
    </div>
  `.trim();

  const whatsappText = [
    `*Berman Estudio Digital* — Nueva reunión (${booking.refCode})`,
    `• Tipo: *${catText}*${booking.promoCode && booking.bookingCategory === "promocion" ? ` (${booking.promoCode})` : ""}`,
    `• Cliente: ${booking.clientName}${booking.company ? ` (${booking.company})` : ""}`,
    `• Contacto: ${booking.clientPhone || "Sin tel"} · ${booking.clientEmail}`,
    `• Fecha: ${booking.dateIso} a las ${booking.timeLabel}`,
    `• Modalidad: ${modText}`,
    `• Proyecto: ${booking.projectType}`,
    booking.notes ? `• Nota: ${booking.notes.slice(0, 180)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, text, html, whatsappText };
}

function modalityLabelLocalized(m: BookingAlertPayload["modality"], lang: "es" | "en"): string {
  if (lang === "en") {
    if (m === "videollamada") return "Video call (Google Meet / Zoom)";
    if (m === "llamada") return "Phone call / WhatsApp";
    return "In-person meeting (Guanacaste)";
  }
  return modalityLabelEs(m);
}

export function buildClientConfirmationContent(booking: BookingAlertPayload) {
  const isEn = booking.lang === "en";
  const modText = modalityLabelLocalized(booking.modality, isEn ? "en" : "es");
  const hasPromo = booking.bookingCategory === "promocion" && Boolean(booking.promoTitle || booking.promoCode);
  const promoLine = hasPromo
    ? `${booking.promoCode ? `${booking.promoCode} — ` : ""}${booking.promoTitle || ""}`
    : "";

  const subject = isEn
    ? `Meeting confirmed (${booking.refCode}) — Berman Estudio Digital`
    : `Confirmación de tu cita (${booking.refCode}) — Berman Estudio Digital`;

  const textLines = isEn
    ? [
        `Hi ${booking.clientName},`,
        ``,
        `We received your meeting request with Berman Estudio Digital. Here is your summary:`,
        `• Reference: ${booking.refCode}`,
        `• Date & time: ${booking.dateIso} · ${booking.timeLabel} (Costa Rica, UTC-6)`,
        `• Format: ${modText}`,
        `• Project: ${booking.projectType}`,
        hasPromo ? `• Promotion requested: ${promoLine}` : "",
        ``,
        `We will send your video call link or confirmation shortly. To reschedule, simply reply to this email or message us on WhatsApp (+${runtimeConfig.notifyWhatsapp}).`,
        ``,
        `Best regards,`,
        `Berman López & Team — Berman Estudio Digital`,
      ]
    : [
        `Hola ${booking.clientName},`,
        ``,
        `Recibimos tu solicitud de reunión con Berman Estudio Digital. Aquí tienes tu resumen:`,
        `• Referencia: ${booking.refCode}`,
        `• Fecha y hora: ${booking.dateIso} · ${booking.timeLabel} (Costa Rica, UTC-6)`,
        `• Modalidad: ${modText}`,
        `• Proyecto: ${booking.projectType}`,
        hasPromo ? `• Promoción solicitada: ${promoLine}` : "",
        ``,
        `En breve te enviaremos el enlace de acceso o confirmación final. Si necesitas reprogramar, responde a este correo o escríbenos por WhatsApp (+${runtimeConfig.notifyWhatsapp}).`,
        ``,
        `Un saludo cordial,`,
        `Berman López y equipo — Berman Estudio Digital`,
      ];

  const text = textLines.filter((l) => l !== null && l !== undefined).join("\n");
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#F6F8FB;padding:24px;color:#0F172A;">
      <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
        <div style="background:#0B1220;padding:20px 24px;color:#FFFFFF;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.06em;color:#93C5FD;text-transform:uppercase;">Berman Estudio Digital</p>
          <h2 style="margin:6px 0 0;font-size:20px;color:#FFFFFF;">${isEn ? "Your meeting request is confirmed" : "Tu solicitud de cita fue recibida"}</h2>
        </div>
        <div style="padding:24px;">
          <p style="margin:0 0 14px;font-size:14px;color:#334155;">
            ${isEn ? `Hi <strong>${escapeHtml(booking.clientName)}</strong>, thank you for booking with us. Here are your appointment details:` : `Hola <strong>${escapeHtml(booking.clientName)}</strong>, gracias por agendar con nosotros. Estos son los detalles de tu reunión:`}
          </p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
            <tr><td style="padding:10px 14px;color:#64748B;border-bottom:1px solid #E2E8F0;">${isEn ? "Reference" : "Referencia"}</td><td style="padding:10px 14px;font-weight:700;font-family:monospace;border-bottom:1px solid #E2E8F0;">${escapeHtml(booking.refCode)}</td></tr>
            <tr><td style="padding:10px 14px;color:#64748B;border-bottom:1px solid #E2E8F0;">${isEn ? "Date & time" : "Fecha y hora"}</td><td style="padding:10px 14px;font-weight:600;border-bottom:1px solid #E2E8F0;">${escapeHtml(booking.dateIso)} · ${escapeHtml(booking.timeLabel)} (CR)</td></tr>
            <tr><td style="padding:10px 14px;color:#64748B;border-bottom:1px solid #E2E8F0;">${isEn ? "Format" : "Modalidad"}</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;">${escapeHtml(modText)}</td></tr>
            <tr><td style="padding:10px 14px;color:#64748B;${hasPromo ? "border-bottom:1px solid #E2E8F0;" : ""}">${isEn ? "Project" : "Proyecto"}</td><td style="padding:10px 14px;${hasPromo ? "border-bottom:1px solid #E2E8F0;" : ""}">${escapeHtml(booking.projectType)}</td></tr>
            ${hasPromo ? `<tr><td style="padding:10px 14px;color:#64748B;">${isEn ? "Promotion" : "Promoción"}</td><td style="padding:10px 14px;color:#B45309;font-weight:600;">${escapeHtml(promoLine)}</td></tr>` : ""}
          </table>
          <p style="margin:18px 0 0;font-size:12px;color:#64748B;line-height:1.5;">
            ${isEn
              ? `We will send your meeting link shortly. Need to reschedule? Reply to this email or message us on WhatsApp at <strong>+${escapeHtml(runtimeConfig.notifyWhatsapp)}</strong>.`
              : `En breve te compartiremos el enlace de acceso. ¿Necesitas reprogramar? Responde a este correo o escríbenos por WhatsApp al <strong>+${escapeHtml(runtimeConfig.notifyWhatsapp)}</strong>.`}
          </p>
        </div>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function dispatchBookingAlert(booking: BookingAlertPayload) {
  trackedBookings.push({
    ...booking,
    createdAtIso: booking.createdAtIso || getLocalNowParts(runtimeConfig.timezone).dateIso,
  });

  if (!runtimeConfig.enabled) {
    return {
      recipientEmail: runtimeConfig.notifyEmail,
      recipientWhatsapp: runtimeConfig.notifyWhatsapp,
      email: { status: "pendiente_config" as DeliveryStatus, detail: "Alertas pausadas en configuración." },
      clientEmail: { status: "pendiente_config" as DeliveryStatus, detail: "Alertas pausadas en configuración." },
      whatsapp: { status: "pendiente_config" as DeliveryStatus, detail: "Alertas pausadas en configuración." },
      summaryText: buildBookingNotificationContent(booking).whatsappText,
    };
  }

  const content = buildBookingNotificationContent(booking);
  const clientContent = buildClientConfirmationContent(booking);
  const [email, clientEmail, whatsapp] = await Promise.all([
    sendEmailNotification({
      to: runtimeConfig.notifyEmail,
      subject: content.subject,
      text: content.text,
      html: content.html,
    }),
    sendEmailNotification({
      to: booking.clientEmail,
      subject: clientContent.subject,
      text: clientContent.text,
      html: clientContent.html,
    }),
    sendWhatsAppNotification({
      toDigits: runtimeConfig.notifyWhatsapp,
      body: content.whatsappText,
    }),
  ]);

  return {
    recipientEmail: runtimeConfig.notifyEmail,
    recipientWhatsapp: runtimeConfig.notifyWhatsapp,
    email,
    clientEmail,
    whatsapp,
    summaryText: content.whatsappText.slice(0, 1180),
  };
}

export function buildDailySummaryContent(
  bookings: BookingAlertPayload[],
  dateIso: string,
  timeLabel: string
) {
  const total = bookings.length;
  const promoList = bookings.filter((b) => b.bookingCategory === "promocion");
  const standardList = bookings.filter((b) => b.bookingCategory === "trabajo_sin_promocion");
  const promoPct = total > 0 ? Math.round((promoList.length / total) * 100) : 0;
  const stdPct = total > 0 ? 100 - promoPct : 0;

  const videoCount = bookings.filter((b) => b.modality === "videollamada").length;
  const callCount = bookings.filter((b) => b.modality === "llamada").length;
  const inPersonCount = bookings.filter((b) => b.modality === "presencial").length;

  const subject = `Resumen diario ${timeLabel} (${dateIso}) — ${total} reuniones (${promoList.length} Promo / ${standardList.length} Sin promo)`;

  const detailLines =
    total === 0
      ? ["No se registraron nuevas reuniones en esta fecha."]
      : bookings.map((b, i) => {
          const cat = b.bookingCategory === "promocion" ? "PROMO" : "SIN PROMO";
          return `${i + 1}. [${cat}] ${b.refCode} · ${b.clientName} (${b.clientPhone || b.clientEmail}) — ${b.dateIso} ${b.timeLabel} · ${b.projectType} (${b.modality})`;
        });

  const text = [
    `RESUMEN DIARIO DE REUNIONES — BERMAN ESTUDIO DIGITAL`,
    `Fecha: ${dateIso} · Corte: ${timeLabel} (${runtimeConfig.timezone})`,
    `Total de reuniones: ${total}`,
    `• Promoción: ${promoList.length} (${promoPct}%)`,
    `• Trabajo sin promoción: ${standardList.length} (${stdPct}%)`,
    `• Modalidades: Videollamada ${videoCount} | Llamada/WA ${callCount} | Presencial ${inPersonCount}`,
    ``,
    `DETALLE:`,
    ...detailLines,
  ].join("\n");

  const rowsHtml =
    total === 0
      ? `<tr><td colspan="4" style="padding:14px;text-align:center;color:#64748B;">Sin nuevas reuniones registradas para ${escapeHtml(dateIso)}.</td></tr>`
      : bookings
          .map((b) => {
            const isPromo = b.bookingCategory === "promocion";
            const badge = isPromo
              ? `<span style="background:#FEF3C7;color:#B45309;padding:2px 8px;border-radius:4px;font-weight:700;font-size:11px;">PROMOCIÓN</span>`
              : `<span style="background:#DBEAFE;color:#1D4ED8;padding:2px 8px;border-radius:4px;font-weight:700;font-size:11px;">SIN PROMOCIÓN</span>`;
            return `<tr>
              <td style="padding:8px;border-bottom:1px solid #E2E8F0;">${badge}</td>
              <td style="padding:8px;border-bottom:1px solid #E2E8F0;"><strong>${escapeHtml(b.clientName)}</strong><br><span style="color:#64748B;font-size:11px;">${escapeHtml(b.refCode)} · ${escapeHtml(b.clientPhone || b.clientEmail)}</span></td>
              <td style="padding:8px;border-bottom:1px solid #E2E8F0;">${escapeHtml(b.dateIso)}<br><span style="color:#64748B;font-size:11px;">${escapeHtml(b.timeLabel)}</span></td>
              <td style="padding:8px;border-bottom:1px solid #E2E8F0;">${escapeHtml(b.projectType)}<br><span style="color:#64748B;font-size:11px;">${escapeHtml(modalityLabelEs(b.modality))}</span></td>
            </tr>`;
          })
          .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:680px;margin:0 auto;background:#F6F8FB;padding:24px;color:#0F172A;">
      <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;padding:24px;">
        <p style="margin:0;font-size:11px;font-weight:700;color:#1D4ED8;text-transform:uppercase;letter-spacing:.05em;">Berman Estudio Digital · Resumen ${escapeHtml(timeLabel)}</p>
        <h2 style="margin:6px 0 16px;font-size:20px;color:#0B1220;">Reporte diario de reuniones (${escapeHtml(dateIso)})</h2>
        <div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
          <div style="flex:1;min-width:130px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;">
            <div style="font-size:11px;color:#64748B;">Total reuniones</div>
            <div style="font-size:24px;font-weight:800;color:#0B1220;">${total}</div>
          </div>
          <div style="flex:1;min-width:130px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:12px;">
            <div style="font-size:11px;color:#92400E;">Promoción</div>
            <div style="font-size:24px;font-weight:800;color:#B45309;">${promoList.length} (${promoPct}%)</div>
          </div>
          <div style="flex:1;min-width:130px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:12px;">
            <div style="font-size:11px;color:#1E40AF;">Trabajo sin promoción</div>
            <div style="font-size:24px;font-weight:800;color:#1D4ED8;">${standardList.length} (${stdPct}%)</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#F1F5F9;text-align:left;">
              <th style="padding:8px;">Clasificación</th>
              <th style="padding:8px;">Cliente</th>
              <th style="padding:8px;">Cita</th>
              <th style="padding:8px;">Proyecto</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `.trim();

  const whatsappText = [
    `*Resumen Diario ${timeLabel} — Berman Estudio*`,
    `Fecha: ${dateIso}`,
    `Total: *${total}* reuniones`,
    `• Promoción: *${promoList.length}* (${promoPct}%)`,
    `• Trabajo sin promoción: *${standardList.length}* (${stdPct}%)`,
    `• Modalidad: Video ${videoCount} · Llamada ${callCount} · Presencial ${inPersonCount}`,
    total > 0 ? `\nDetalle:` : `\nSin reuniones nuevas hoy.`,
    ...detailLines.slice(0, 10),
  ]
    .join("\n")
    .slice(0, 1180);

  return {
    subject,
    text,
    html,
    whatsappText,
    total,
    promoCount: promoList.length,
    standardCount: standardList.length,
  };
}

export async function runDailySummary(options?: {
  bookingsOverride?: BookingAlertPayload[];
  dateIsoOverride?: string;
}): Promise<DigestRunRecord> {
  const nowParts = getLocalNowParts(runtimeConfig.timezone);
  const dateIso = options?.dateIsoOverride || nowParts.dateIso;

  const sourceList = options?.bookingsOverride
    ? options.bookingsOverride
    : trackedBookings.filter((b) => (b.createdAtIso || dateIso).startsWith(dateIso));

  const built = buildDailySummaryContent(
    sourceList,
    dateIso,
    runtimeConfig.dailySummaryTime
  );

  const [email, whatsapp] = await Promise.all([
    sendEmailNotification({
      to: runtimeConfig.notifyEmail,
      subject: built.subject,
      text: built.text,
      html: built.html,
    }),
    sendWhatsAppNotification({
      toDigits: runtimeConfig.notifyWhatsapp,
      body: built.whatsappText,
    }),
  ]);

  const record: DigestRunRecord = {
    id: `RESUMEN-${dateIso}-${Date.now().toString().slice(-4)}`,
    dateIso,
    timeExecuted: `${nowParts.hhmm} (${runtimeConfig.timezone})`,
    timezone: runtimeConfig.timezone,
    totalMeetings: built.total,
    promoCount: built.promoCount,
    standardCount: built.standardCount,
    email,
    whatsapp,
    summaryText: built.whatsappText,
    recipientEmail: runtimeConfig.notifyEmail,
    recipientWhatsapp: runtimeConfig.notifyWhatsapp,
  };

  digestHistory.unshift(record);
  if (digestHistory.length > 30) digestHistory.pop();
  lastDailyRunDateIso = dateIso;

  return record;
}

export function startDailySummaryScheduler() {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(() => {
    if (!runtimeConfig.enabled || !runtimeConfig.dailySummaryEnabled) return;
    const now = getLocalNowParts(runtimeConfig.timezone);
    if (now.hhmm === runtimeConfig.dailySummaryTime && lastDailyRunDateIso !== now.dateIso) {
      lastDailyRunDateIso = now.dateIso;
      void runDailySummary().then((res) => {
        console.log(
          `[Resumen 5PM] ${res.dateIso}: ${res.totalMeetings} reuniones (${res.promoCount} promo / ${res.standardCount} sin promo) | Email: ${res.email.status} | WA: ${res.whatsapp.status}`
        );
      });
    }
  }, 30_000);
}
