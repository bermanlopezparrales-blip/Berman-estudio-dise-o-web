export type LeadPriorityTier = 'alta' | 'media' | 'baja';

export interface LeadPriorityResult {
  score: number;
  tier: LeadPriorityTier;
  label: string;
  reasons: string[];
}

export interface LeadScoreInput {
  email?: string;
  phone?: string;
  company?: string;
  serviceInterest?: string;
  message?: string;
  source?: string;
  status?: string;
  estimatedUsd?: number;
  followUpDate?: string;
  createdAtMs?: number;
}

const HIGH_TICKET_KEYWORDS = [
  'crm',
  'gemini',
  'ia',
  'chatbot',
  'maqueta',
  '3d',
  'lidar',
  'inmobiliari',
  'bienes',
  'portal',
  'hotel',
  'resort',
  'arquitect',
  'constructora',
  'tienda',
  'ecommerce',
  'e-commerce',
  'empresarial',
  'automatiz',
  'app',
];

const MEDIUM_TICKET_KEYWORDS = [
  'web',
  'pagina',
  'página',
  'sitio',
  'mantenimiento',
  'soporte',
  'seo',
  'drone',
  'dron',
  'video',
  'plano',
];

export function computeLeadPriority(input: LeadScoreInput): LeadPriorityResult {
  let score = 15;
  const reasons: string[] = [];

  const email = (input.email || '').trim();
  const phone = (input.phone || '').replace(/\D/g, '');
  const company = (input.company || '').trim();
  const source = (input.source || '').toLowerCase();
  const combined = `${input.serviceInterest || ''} ${input.message || ''}`.toLowerCase();
  const status = (input.status || '').toLowerCase();

  // Contact completeness
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    score += 12;
    reasons.push('Correo válido');
    // Corporate email bonus (not free provider)
    if (!/@(gmail|hotmail|outlook|yahoo|icloud|live)\./i.test(email)) {
      score += 6;
      reasons.push('Correo corporativo');
    }
  }
  if (phone.length >= 8) {
    score += 12;
    reasons.push('Teléfono/WhatsApp');
  }
  if (company.length >= 2) {
    score += 6;
    reasons.push('Empresa identificada');
  }

  // Channel intent
  if (source.includes('agenda') || source.includes('cita')) {
    score += 20;
    reasons.push('Cita agendada');
  } else if (source.includes('cotizador') || source.includes('quote')) {
    score += 18;
    reasons.push('Usó cotizador');
  } else if (source.includes('gemini') || source.includes('asistente')) {
    score += 12;
    reasons.push('Consulta vía IA');
  } else if (source.includes('b horizonte') || source.includes('maqueta')) {
    score += 15;
    reasons.push('Interés en maqueta 3D');
  }

  // Deal size or service complexity
  if (typeof input.estimatedUsd === 'number' && input.estimatedUsd > 0) {
    if (input.estimatedUsd >= 1800) {
      score += 20;
      reasons.push('Ticket alto ($1,800+)');
    } else if (input.estimatedUsd >= 900) {
      score += 14;
      reasons.push('Ticket medio ($900+)');
    } else {
      score += 8;
      reasons.push('Ticket inicial');
    }
  } else if (HIGH_TICKET_KEYWORDS.some((kw) => combined.includes(kw))) {
    score += 16;
    reasons.push('Servicio de alto valor');
  } else if (MEDIUM_TICKET_KEYWORDS.some((kw) => combined.includes(kw))) {
    score += 8;
    reasons.push('Interés web definido');
  }

  // Message depth
  if ((input.message || '').trim().length >= 45) {
    score += 5;
    reasons.push('Detalle claro');
  }

  // Recency
  if (typeof input.createdAtMs === 'number' && input.createdAtMs > 0) {
    const daysAgo = (Date.now() - input.createdAtMs) / (1000 * 60 * 60 * 24);
    if (daysAgo <= 2) {
      score += 10;
      reasons.push('Reciente (≤48h)');
    } else if (daysAgo <= 7) {
      score += 6;
    } else if (daysAgo <= 14) {
      score += 3;
    }
  }

  // Follow-up urgency
  if (input.followUpDate && /^\d{4}-\d{2}-\d{2}$/.test(input.followUpDate)) {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (input.followUpDate <= todayIso && status !== 'cerrado' && status !== 'archivada') {
      score += 8;
      reasons.push('Seguimiento pendiente hoy');
    }
  }

  // Terminal status capping so active leads surface first
  if (status === 'cerrado' || status === 'archivada') {
    score = Math.min(score, 32);
  } else if (status === 'cotizado' || status === 'enviada') {
    score += 4;
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const tier: LeadPriorityTier =
    clamped >= 72 ? 'alta' : clamped >= 45 ? 'media' : 'baja';
  const label =
    tier === 'alta' ? 'Alta' : tier === 'media' ? 'Media' : 'Baja';

  return {
    score: clamped,
    tier,
    label,
    reasons: reasons.slice(0, 3),
  };
}
