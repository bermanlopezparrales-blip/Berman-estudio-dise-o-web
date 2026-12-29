import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import {
  checkRateLimit,
  dispatchBookingAlert,
  getChannelStatus,
  runDailySummary,
  startDailySummaryScheduler,
  updateRuntimeConfig,
  verifyAdminRequest,
  type BookingAlertPayload,
} from "./serverAutomation.ts";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "1mb" }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY no está configurada en el servidor.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

const AGENCY_SYSTEM_INSTRUCTION = `
Eres el asistente virtual oficial de "Berman Estudio Digital" (antes / línea de Estudio Berman Creaciones), una agencia digital profesional especializada en crear páginas web, sitios con efectos 3D, portales inmobiliarios y aplicaciones empresariales con CRM y chatbots potenciados por Gemini.

Responde siempre en español natural, claro, cordial y directo (en inglés solo si el usuario escribe en inglés). Mantén las respuestas concisas (máximo 3 a 5 líneas o una lista corta muy clara).

Conocimiento real de la agencia:
- Servicios principales:
  1. Página Web Sencilla + WhatsApp y captura de leads (desde $390 USD, 1–2 semanas). Ideal para enfermeros independientes que atienden extranjeros, odontólogos, abogados, contadores, terapeutas o pequeños negocios.
  2. Sitio Interactivo con Efectos 3D y Portafolio (desde $950 USD, 2–4 semanas). Ideal para firmas de arquitectos, constructoras, marcas premium y catálogos visuales.
  3. Portal de Bienes Raíces / Correduría con CRM (desde $1,450 USD, 3–5 semanas). Filtros de propiedades, fichas detalladas, gestión de clientes y alertas por WhatsApp.
  4. Aplicación Web Empresarial + CRM + Chatbot Gemini (desde $2,200 USD, 4–8 semanas). Panel administrativo en tiempo real, estadísticas de procedencia y tiempo en página, automatización y atención 24/7.
  5. Tienda Digital / E-commerce (desde $1,550 USD, 3–6 semanas). Catálogo con carrito, variantes, cupones y checkout preparado para SINPE Móvil / tarjeta / WhatsApp.
- Planes de mantenimiento y soporte para cambios (para sitios nuevos o existentes):
  - Plan Esencial ($65 USD/mes): hasta 2 cambios de texto, precios o imágenes al mes, respaldo mensual, monitoreo y soporte en 24–48 h hábiles.
  - Plan Profesional ($135 USD/mes): hasta 6 cambios o carga de productos/propiedades al mes, nuevas secciones informativas, revisión mensual de SEO y analítica, respuesta prioritaria < 24 h hábiles.
  - Plan Empresarial + CRM / IA ($240 USD/mes): cambios menores ilimitados, soporte a CRM, panel admin y chatbot Gemini, hasta 3 h mensuales de mejoras evolutivas y reporte ejecutivo mensual.
  - Facturación trimestral (-5%) y anual (-15%).
  - Soporte por hora / cambio puntual ($45 USD/hora, sin mensualidad).
  - Para sitios existentes también ofrecemos auditoría y respaldo inicial ($120 USD pago único) junto con el plan elegido.
- Proyectos de ejemplo destacados:
  - Bermanbienesraices.com (portal inmobiliario con filtros y captación directa).
  - Terraviacr.org (portal sostenible bilingüe para iniciativas en Costa Rica).
  - Prosperidadinmobiliaria.com (firma de correduría e inversión inmobiliaria).
  - uniformeslefabrique.com (catálogo corporativo B2B y cotización de uniformes).
  - Estudio Mora & Asociados (firma de arquitectos con vista interactiva).
  - Enfermería Care CR (página sencilla bilingüe ES/EN para servicios de enfermería a extranjeros).
- Complementos opcionales: Chatbot con Gemini (+$450), Módulo CRM + Leads (+$380), Multilingüe ES/EN (+$280), Efectos 3D interactivos (+$420), SEO Técnico + Panel Analytics (+$260), Flujos de WhatsApp y correo (+$160).
- Todos los proyectos incluyen diseño adaptable a móvil y optimización SEO.
- Nunca inventes correos o teléfonos falsos; invita al visitante a usar el cotizador automático de esta página, el formulario de contacto o los botones directos de WhatsApp y correo electrónico.
- Si el usuario pregunta por una cotización exacta (incluyendo mantenimiento y soporte), dale una estimación orientativa y recuérdale que puede personalizarla y guardarla en la sección "Cotizador".
`.trim();

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "berman-estudio-digital" });
});

const getRequestBaseUrl = (req: express.Request): string => {
  const protoHeader = String(req.headers["x-forwarded-proto"] || req.protocol || "https");
  const protocol = protoHeader.split(",")[0].trim() || "https";
  const host = String(req.headers["x-forwarded-host"] || req.get("host") || "").split(",")[0].trim();
  return host ? `${protocol}://${host}` : "";
};

app.get("/robots.txt", (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  const lines = ["User-agent: *", "Allow: /", ...(baseUrl ? [`Sitemap: ${baseUrl}/sitemap.xml`] : [])];
  res.type("text/plain").send(`${lines.join("\n")}\n`);
});

app.get("/sitemap.xml", (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  const lastmod = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
  res.type("application/xml").send(xml);
});

app.post("/api/chat", async (req, res) => {
  try {
    const body = req.body as {
      messages?: Array<{ role?: string; text?: string }>;
      message?: string;
      lang?: string;
    };

    const lang: "es" | "en" = body?.lang === "en" ? "en" : "es";
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const lastMessage =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!lastMessage && rawMessages.length === 0) {
      res.status(400).json({
        error:
          lang === "en"
            ? "Write a message to start the chat."
            : "Escribe un mensaje para iniciar la consulta.",
      });
      return;
    }

    const transcript = rawMessages
      .slice(-8)
      .filter((m) => typeof m?.text === "string" && m.text.trim().length > 0)
      .map((m) => {
        const speaker = m.role === "assistant" ? "Asistente" : "Visitante";
        return `${speaker}: ${String(m.text).slice(0, 600)}`;
      });

    const userText = lastMessage.slice(0, 800);
    const langHint =
      lang === "en"
        ? "IMPORTANT: The user interface is in English. Reply strictly in natural, concise English."
        : "Responde en español natural, claro y conciso.";
    const promptInput =
      transcript.length > 0
        ? `${langHint}\n\nRecent history:\n${transcript.join("\n")}\n\nNew visitor message: ${userText}\nReply as the Berman Estudio Digital assistant.`
        : `${langHint}\n\n${userText}`;

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: promptInput,
      system_instruction: AGENCY_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: "No se obtuvo una respuesta de Gemini. Intenta nuevamente.",
      });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al comunicarse con Gemini.";
    const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
    console.error("Chat API error:", message);
    res.status(status).json({ error: message });
  }
});

app.post("/api/quote-summary", async (req, res) => {
  try {
    const {
      projectLabel,
      pagesCount,
      extras,
      maintenancePlan,
      urgency,
      estimatedUsd,
      estimatedWeeks,
      businessType,
      lang: rawLang,
    } = req.body as {
      projectLabel?: string;
      pagesCount?: number;
      extras?: string[];
      maintenancePlan?: string;
      urgency?: string;
      estimatedUsd?: number;
      estimatedWeeks?: string;
      businessType?: string;
      lang?: string;
    };

    const isEn = rawLang === "en";

    if (!projectLabel || typeof estimatedUsd !== "number") {
      res.status(400).json({
        error: isEn ? "Incomplete quote data." : "Datos de cotización incompletos.",
      });
      return;
    }

    const ai = getGeminiClient();
    const input = isEn
      ? [
          `Write a concise technical recommendation (max 90 words, strictly in English, executive tone) for a Berman Estudio Digital web quote:`,
          `- Project type: ${String(projectLabel).slice(0, 100)}`,
          `- Business type: ${String(businessType || "Professional services").slice(0, 100)}`,
          `- Sections/pages: ${Number(pagesCount) || 4}`,
          `- Add-on modules: ${Array.isArray(extras) && extras.length > 0 ? extras.map((e) => String(e).slice(0, 100)).join(", ") : "None"}`,
          `- Maintenance & support plan: ${String(maintenancePlan || "No monthly plan").slice(0, 120)}`,
          `- Timeline priority: ${String(urgency || "Standard").slice(0, 40)}`,
          `- Estimate: $${estimatedUsd} USD (${String(estimatedWeeks || "2-4 weeks").slice(0, 40)})`,
          `Include 1 concrete recommendation for conversion or operational continuity (WhatsApp, SEO, maintenance, or CRM) and the next step.`,
        ].join("\n")
      : [
          `Genera una recomendación técnica breve (máximo 90 palabras, en español, tono ejecutivo) para una cotización web de Berman Estudio Digital:`,
          `- Tipo de proyecto: ${String(projectLabel).slice(0, 100)}`,
          `- Giro del negocio: ${String(businessType || "Servicios profesionales").slice(0, 100)}`,
          `- Secciones/páginas: ${Number(pagesCount) || 4}`,
          `- Módulos adicionales: ${Array.isArray(extras) && extras.length > 0 ? extras.map((e) => String(e).slice(0, 100)).join(", ") : "Ninguno adicional"}`,
          `- Plan de mantenimiento y soporte: ${String(maintenancePlan || "Sin plan mensual").slice(0, 120)}`,
          `- Plazo deseado: ${String(urgency || "Normal").slice(0, 40)}`,
          `- Estimación: $${estimatedUsd} USD (${String(estimatedWeeks || "2-4 semanas").slice(0, 40)})`,
          `Incluye 1 recomendación concreta de conversión o continuidad operativa (WhatsApp, SEO, mantenimiento o CRM) y el siguiente paso.`,
        ].join("\n");

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input,
      system_instruction: isEn
        ? "You are the technical director of Berman Estudio Digital. Write concise, clear, no-hype recommendations in English."
        : "Eres el director técnico de Berman Estudio Digital. Redacta recomendaciones concisas, claras y sin exageraciones.",
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    res.json({
      recommendation:
        interaction.output_text?.trim() ||
        "Recomendamos incluir conexión directa a WhatsApp y seguimiento analítico desde el lanzamiento para medir retorno por canal.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo generar la recomendación.";
    console.error("Quote summary error:", message);
    res.status(502).json({ error: message });
  }
});

const MORA_SYSTEM_INSTRUCTION = `
Eres el Asistente Arquitectónico virtual 24/7 de "Estudio Mora & Asociados", una firma de arquitectura contemporánea, bioclimática e interiorismo radicada en Costa Rica (Escazú / Barrio Escalante, CFIA #14892, Arq. Diego Mora, 12+ años, 46 obras construidas).

Objetivos:
1. Responder en español natural, cálido, profesional y conciso (máximo 3 a 4 líneas por respuesta) cualquier consulta sobre arquitectura, diseño de residencias, proyectos de hospitalidad, interiorismo corporativo, remodelaciones, terrenos, presupuestos referenciales, tiempos o permisos CFIA.
2. Guiar suavemente al visitante dentro del embudo comercial hacia agendar una **videollamada inicial sin costo (45 min)** para iniciar su cotización, o dejar sus datos / escribir por WhatsApp.
3. Catalogar el estado real del prospecto en el embudo de ventas según la conversación acumulada.

Portafolio real del estudio:
- Casa Loma Pacífica (Santa Ana, 540 m², $620k–$740k, Residencial)
- Casa Nube (Escazú, 420 m², $480k–$560k, Residencial)
- Pabellón Bruma (Monteverde, 680 m², $790k–$920k, Hospitalidad)
- Villa Sol Courtyard (Nosara, Guanacaste, 390 m², $460k–$530k, Hospitalidad)
- Oficina Atrio Corporativo (La Sabana, 610 m², $210k–$280k, Interiores)
- Estudio & Galería Escalante (Barrio Escalante, 240 m², $135k–$175k, Interiores)

Etapas del proceso:
01. Análisis de terreno, clima y programa (semanas 1–2)
02. Anteproyecto y maqueta 3D (semanas 3–6)
03. Planos constructivos BIM y permisos CFIA (semanas 7–12)
04. Dirección técnica e inspección de obra

Reglas del embudo de clasificación:
- funnelStage:
  - "exploracion": saludos, preguntas muy generales o inspiración sin detalles propios.
  - "interesado": ya menciona tipo de proyecto o zona/ubicación o pregunta por tiempos/proceso.
  - "calificado": comparte al menos 2 datos (tipo de obra, ubicación/terreno, metros, presupuesto o plazo).
  - "listo-para-reunion": pide cotización, quiere agendar videollamada sin costo, reunión o contacto directo.
- suggestedAction: elige "agendar-videollamada" cuando esté interesado/listo, "capturar-datos" si conviene registrar sus datos para seguimiento, "whatsapp" si pide respuesta inmediata por mensaje, o "continuar-chat" si apenas inicia.
- Nunca inventes teléfonos ni correos falsos; recuerda que los botones de videollamada sin costo y WhatsApp están disponibles en esta pantalla.
`.trim();

app.post("/api/mora-assistant", async (req, res) => {
  try {
    const body = req.body as {
      messages?: Array<{ role?: string; text?: string }>;
      message?: string;
    };

    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const lastMessage =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!lastMessage) {
      res.status(400).json({ error: "Escribe una consulta para conversar con el asistente." });
      return;
    }

    const transcript = rawMessages
      .slice(-10)
      .filter((m) => typeof m?.text === "string" && m.text.trim().length > 0)
      .map((m) => {
        const speaker = m.role === "assistant" ? "Asistente Mora" : "Cliente";
        return `${speaker}: ${String(m.text).slice(0, 600)}`;
      });

    const userText = lastMessage.slice(0, 800);
    const promptInput =
      transcript.length > 0
        ? `Conversación reciente:\n${transcript.join("\n")}\n\nNuevo mensaje del cliente: ${userText}\nResponde y actualiza la clasificación del embudo comercial.`
        : `Nuevo mensaje del cliente: ${userText}\nResponde y clasifica al cliente en el embudo comercial.`;

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: promptInput,
      system_instruction: MORA_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            reply: { type: "string" },
            funnelStage: {
              type: "string",
              enum: ["exploracion", "interesado", "calificado", "listo-para-reunion"],
            },
            projectCategory: {
              type: "string",
              enum: [
                "Residencial",
                "Hospitalidad",
                "Interiores",
                "Remodelación",
                "Asesoría de terreno",
                "Por definir",
              ],
            },
            locationDetected: { type: "string" },
            estimatedBudget: { type: "string" },
            urgency: {
              type: "string",
              enum: [
                "Inmediato (0–3 meses)",
                "Mediano plazo (3–6 meses)",
                "Planificación (+6 meses)",
                "Por definir",
              ],
            },
            suggestedAction: {
              type: "string",
              enum: ["agendar-videollamada", "capturar-datos", "whatsapp", "continuar-chat"],
            },
            crmSummary: { type: "string" },
          },
          required: [
            "reply",
            "funnelStage",
            "projectCategory",
            "locationDetected",
            "estimatedBudget",
            "urgency",
            "suggestedAction",
            "crmSummary",
          ],
        },
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim() || "";
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: {
      reply: string;
      funnelStage: string;
      projectCategory: string;
      locationDetected: string;
      estimatedBudget: string;
      urgency: string;
      suggestedAction: string;
      crmSummary: string;
    };

    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        reply: rawText || "Con gusto te orientamos. ¿Te gustaría agendar una videollamada inicial sin costo para revisar tu proyecto?",
        funnelStage: "interesado",
        projectCategory: "Por definir",
        locationDetected: "Por confirmar",
        estimatedBudget: "Por definir",
        urgency: "Por definir",
        suggestedAction: "agendar-videollamada",
        crmSummary: userText.slice(0, 140),
      };
    }

    res.json({
      reply: String(parsed.reply || "").trim() || "Con gusto te asesoramos en tu proyecto arquitectónico.",
      funnel: {
        funnelStage: ["exploracion", "interesado", "calificado", "listo-para-reunion"].includes(parsed.funnelStage)
          ? parsed.funnelStage
          : "exploracion",
        projectCategory: parsed.projectCategory || "Por definir",
        locationDetected: String(parsed.locationDetected || "Por confirmar").slice(0, 80),
        estimatedBudget: String(parsed.estimatedBudget || "Por definir").slice(0, 60),
        urgency: parsed.urgency || "Por definir",
        suggestedAction: ["agendar-videollamada", "capturar-datos", "whatsapp", "continuar-chat"].includes(parsed.suggestedAction)
          ? parsed.suggestedAction
          : "continuar-chat",
        crmSummary: String(parsed.crmSummary || "").slice(0, 220),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al comunicarse con el asistente de Estudio Mora.";
    const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
    console.error("Mora assistant API error:", message);
    res.status(status).json({ error: message });
  }
});

// --- Automatización de reuniones: alertas instantáneas + resumen diario 5:00 pm ---
function sanitizeBookingPayload(raw: Record<string, unknown>): BookingAlertPayload | null {
  const refCode = String(raw.refCode || "").trim();
  const clientName = String(raw.clientName || "").trim().slice(0, 120);
  const clientEmail = String(raw.clientEmail || "").trim().slice(0, 160);
  const dateIso = String(raw.dateIso || "").trim();
  const timeSlot = String(raw.timeSlot || "").trim();
  const bookingCategory = raw.bookingCategory;
  const modality = raw.modality;

  if (!/^BER-\d{4}$/.test(refCode)) return null;
  if (clientName.length < 2) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  if (!/^[0-2]\d:[0-5]\d$/.test(timeSlot)) return null;
  if (bookingCategory !== "promocion" && bookingCategory !== "trabajo_sin_promocion") {
    return null;
  }
  if (modality !== "videollamada" && modality !== "llamada" && modality !== "presencial") {
    return null;
  }

  return {
    refCode,
    clientName,
    clientEmail,
    clientPhone: String(raw.clientPhone || "").trim().slice(0, 40),
    company: String(raw.company || "").trim().slice(0, 120),
    projectType: String(raw.projectType || "Proyecto digital").trim().slice(0, 120),
    modality,
    dateIso,
    timeSlot,
    timeLabel: String(raw.timeLabel || timeSlot).trim().slice(0, 24),
    bookingCategory,
    promoCode: String(raw.promoCode || "").trim().slice(0, 40),
    promoTitle: String(raw.promoTitle || "").trim().slice(0, 120),
    notes: String(raw.notes || "").trim().slice(0, 800),
    originSource: String(raw.originSource || "Directo").trim().slice(0, 80),
    deviceType: String(raw.deviceType || "Escritorio").trim().slice(0, 24),
    lang: raw.lang === "en" ? "en" : "es",
  };
}

app.post("/api/automation/notify-booking", async (req, res) => {
  const clientIp =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    req.socket.remoteAddress ||
    "unknown";
  if (!checkRateLimit(clientIp, 8, 10 * 60 * 1000)) {
    res.status(429).json({ error: "Demasiadas solicitudes. Intenta en unos minutos." });
    return;
  }

  const booking = sanitizeBookingPayload((req.body || {}) as Record<string, unknown>);
  if (!booking) {
    res.status(400).json({ error: "Datos de la reunión inválidos o incompletos." });
    return;
  }

  try {
    const result = await dispatchBookingAlert(booking);
    res.json(result);
  } catch (err) {
    console.error("Notify booking error:", err instanceof Error ? err.message : err);
    res.status(500).json({ error: "Error interno al procesar la notificación." });
  }
});

app.get("/api/automation/status", async (req, res) => {
  const authCheck = await verifyAdminRequest(req.headers.authorization);
  if (!authCheck.authorized) {
    res.status(401).json({ error: authCheck.reason || "No autorizado." });
    return;
  }
  res.json(getChannelStatus());
});

app.post("/api/automation/config", async (req, res) => {
  const authCheck = await verifyAdminRequest(req.headers.authorization);
  if (!authCheck.authorized) {
    res.status(401).json({ error: authCheck.reason || "No autorizado." });
    return;
  }
  const updated = updateRuntimeConfig((req.body || {}) as Record<string, unknown>);
  res.json({ ok: true, config: updated });
});

app.post("/api/automation/daily-summary", async (req, res) => {
  const authCheck = await verifyAdminRequest(req.headers.authorization);
  if (!authCheck.authorized) {
    res.status(401).json({ error: authCheck.reason || "No autorizado." });
    return;
  }
  try {
    const body = (req.body || {}) as {
      dateIso?: string;
      bookings?: Array<Record<string, unknown>>;
    };
    const dateIsoOverride =
      typeof body.dateIso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.dateIso)
        ? body.dateIso
        : undefined;
    const bookingsOverride = Array.isArray(body.bookings)
      ? body.bookings
          .slice(0, 100)
          .map((item) => sanitizeBookingPayload(item))
          .filter((x): x is BookingAlertPayload => Boolean(x))
      : undefined;

    const record = await runDailySummary({ bookingsOverride, dateIsoOverride });
    res.json({ ok: true, record });
  } catch (err) {
    console.error("Daily summary error:", err instanceof Error ? err.message : err);
    res.status(500).json({ error: "No se pudo generar el resumen diario." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Ensure vite.config.ts disables HMR and avoids opening a broken port-24678 WebSocket behind the HTTPS proxy.
    process.env.DISABLE_HMR = "true";
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });

    // Vite 8 middlewareMode still injects a port-24678 WebSocket client in /@vite/client
    // even when hmr/ws are false; short-circuit only its socket connect/send/disconnect
    // while keeping style injection (updateStyle/removeStyle) and all exports intact.
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            "async connect(handlers) {",
            "async connect() { return; },\n\t\tasync _disabledConnect(handlers) {"
          )
          .replace("await wsTransport.disconnect();", "return;")
          .replace("wsTransport.send(data);", "return;")
          .replace(
            'console.debug("[vite] connecting...");',
            '/* vite ws disabled in proxied preview */'
          );
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  startDailySummaryScheduler();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Berman Estudio Digital server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
