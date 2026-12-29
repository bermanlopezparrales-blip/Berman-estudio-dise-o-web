import { jsPDF } from 'jspdf';

export interface ProposalPdfData {
  lang?: 'es' | 'en';
  referenceId?: string | null;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  businessType?: string;
  projectLabel: string;
  pagesCount?: number;
  urgencyLabel?: string;
  estimatedWeeks?: string;
  extras?: string[];
  estimatedUsd: number;
  estimatedCrc?: number;
  promoText?: string;
  aiRecommendation?: string;
  notes?: string;
  whatsappNumber?: string;
  contactEmail?: string;
}

const DEFAULT_USD_TO_CRC = 515;

export function generateProposalPdf(data: ProposalPdfData): void {
  const isEn = data.lang === 'en';
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentW = pageW - margin * 2;

  const usd = Math.max(0, Number(data.estimatedUsd || 0));
  const crc = Math.round(data.estimatedCrc || usd * DEFAULT_USD_TO_CRC);
  const refCode = data.referenceId ? data.referenceId.slice(-6).toUpperCase() : 'EST';
  const today = new Date();
  const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
  const locale = isEn ? 'en-US' : 'es-CR';
  const dateStr = today.toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' });
  const validStr = validUntil.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });

  const ensureSpace = (neededPt: number, currentY: number): number => {
    if (currentY + neededPt > pageH - 64) {
      doc.addPage();
      doc.setFillColor(246, 248, 251);
      doc.rect(0, 0, pageW, 28, 'F');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('Berman Estudio Digital · Ref. #' + refCode, margin, 18);
      return 50;
    }
    return currentY;
  };

  // Top Navy Header Band
  doc.setFillColor(11, 18, 32); // #0B1220
  doc.rect(0, 0, pageW, 118, 'F');
  doc.setFillColor(29, 78, 216); // #1D4ED8 accent stripe
  doc.rect(0, 118, pageW, 4, 'F');

  // Brand title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Berman Estudio Digital', margin, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(191, 219, 254);
  doc.text(
    isEn
      ? 'Websites, 3D Virtual Maquettes, Real Estate Portals & CRM'
      : 'Páginas Web, Maquetas Virtuales 3D, Portales y CRM',
    margin,
    66
  );
  doc.setTextColor(148, 163, 184);
  doc.text('Estudio Berman Creaciones · Guanacaste, Costa Rica', margin, 82);

  // Proposal badge on right
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(isEn ? 'COMMERCIAL PROPOSAL' : 'PROPUESTA COMERCIAL', pageW - margin, 46, {
    align: 'right',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(125, 211, 252);
  doc.text(`Ref. #${refCode}`, pageW - margin, 64, { align: 'right' });
  doc.setTextColor(203, 213, 225);
  doc.setFontSize(8.5);
  doc.text(dateStr, pageW - margin, 80, { align: 'right' });
  doc.text(`${isEn ? 'Valid until' : 'Válida hasta'}: ${validStr}`, pageW - margin, 94, {
    align: 'right',
  });

  let y = 148;

  // Two-column Client & Investment Summary Boxes
  const colGap = 16;
  const colW = (contentW - colGap) / 2;

  // Client box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, colW, 92, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(29, 78, 216);
  doc.text(isEn ? 'PREPARED FOR' : 'PREPARADO PARA', margin + 14, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  const clientTitle = data.clientName?.trim() || (isEn ? 'Prospective Client' : 'Cliente Potencial');
  doc.text(doc.splitTextToSize(clientTitle, colW - 28)[0], margin + 14, y + 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  let cy = y + 54;
  if (data.businessType?.trim()) {
    doc.text(doc.splitTextToSize(data.businessType.trim(), colW - 28)[0], margin + 14, cy);
    cy += 13;
  }
  if (data.clientEmail?.trim()) {
    doc.text(doc.splitTextToSize(data.clientEmail.trim(), colW - 28)[0], margin + 14, cy);
    cy += 13;
  }
  if (data.clientPhone?.trim()) {
    doc.text(data.clientPhone.trim(), margin + 14, cy);
  }

  // Investment box
  const rightX = margin + colW + colGap;
  doc.setFillColor(11, 18, 32);
  doc.roundedRect(rightX, y, colW, 92, 8, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(125, 211, 252);
  doc.text(isEn ? 'ESTIMATED INVESTMENT' : 'INVERSIÓN ESTIMADA', rightX + 14, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text(`$${usd.toLocaleString('en-US')} USD`, rightX + 14, y + 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(186, 230, 253);
  doc.text(
    `${isEn ? 'Approx.' : 'Aprox.'} CRC ${crc.toLocaleString('en-US')}`,
    rightX + 14,
    y + 66
  );

  if (data.estimatedWeeks) {
    doc.setTextColor(203, 213, 225);
    doc.setFontSize(8.5);
    doc.text(
      `${isEn ? 'Estimated delivery' : 'Plazo estimado'}: ${data.estimatedWeeks}`,
      rightX + 14,
      y + 80
    );
  }

  y += 116;

  // Project Overview Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(isEn ? 'Project Summary' : 'Resumen del Proyecto', margin, y);
  y += 12;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentW, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(isEn ? 'CONCEPT' : 'CONCEPTO', margin + 12, y + 15);
  doc.text(isEn ? 'DETAIL' : 'DETALLE', margin + 210, y + 15);
  y += 24;

  const summaryRows: Array<[string, string]> = [
    [isEn ? 'Main Service / Solution' : 'Servicio / Solución principal', data.projectLabel],
  ];
  if (data.pagesCount && data.pagesCount > 0) {
    summaryRows.push([
      isEn ? 'Estimated Scope' : 'Alcance estimado',
      `${data.pagesCount} ${isEn ? 'sections / views' : 'secciones / vistas'}`,
    ]);
  }
  if (data.urgencyLabel) {
    summaryRows.push([isEn ? 'Priority / Timeline' : 'Prioridad / Entrega', data.urgencyLabel]);
  }
  summaryRows.push([
    isEn ? 'Responsive Design' : 'Diseño Adaptable',
    isEn ? 'Included (Desktop, Tablet & Mobile)' : 'Incluido (PC, Tablet y Móvil)',
  ]);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  summaryRows.forEach(([label, val], idx) => {
    const valLines = doc.splitTextToSize(val, contentW - 224);
    const rowH = Math.max(24, valLines.length * 13 + 10);
    y = ensureSpace(rowH, y);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentW, rowH, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + rowH, margin + contentW, y + rowH);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 12, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(valLines, margin + 210, y + 16);
    y += rowH;
  });

  y += 22;

  // Included Modules & Extras
  y = ensureSpace(60, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(isEn ? 'Included Scope & Modules' : 'Alcance y Módulos Incluidos', margin, y);
  y += 14;

  const bullets = [
    isEn
      ? 'Responsive interface optimized for fast mobile and desktop loading.'
      : 'Interfaz responsive optimizada para carga rápida en móvil y escritorio.',
    isEn
      ? 'Technical SEO setup, OpenGraph sharing cards, and contact links.'
      : 'Configuración base de SEO técnico, etiquetas sociales y enlaces de contacto.',
    ...(data.extras && data.extras.length > 0
      ? data.extras
      : [
          isEn
            ? 'Standard base configuration ready for launch.'
            : 'Configuración base estándar lista para publicación.',
        ]),
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(51, 65, 85);
  bullets.forEach((b) => {
    const lines = doc.splitTextToSize(b, contentW - 20);
    y = ensureSpace(lines.length * 13 + 6, y);
    doc.setFillColor(29, 78, 216);
    doc.circle(margin + 6, y - 3, 2.2, 'F');
    doc.text(lines, margin + 16, y);
    y += lines.length * 13 + 5;
  });

  // Promo Banner Box
  if (data.promoText?.trim()) {
    const lines = doc.splitTextToSize(data.promoText.trim(), contentW - 28);
    const boxH = lines.length * 13 + 28;
    y = ensureSpace(boxH + 14, y + 8);
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(margin, y, contentW, boxH, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    doc.text(isEn ? 'APPLICABLE PROMOTION' : 'PROMOCIÓN APLICABLE', margin + 14, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(120, 53, 15);
    doc.text(lines, margin + 14, y + 30);
    y += boxH + 14;
  }

  // Technical Recommendation Box
  if (data.aiRecommendation?.trim()) {
    const lines = doc.splitTextToSize(data.aiRecommendation.trim(), contentW - 28);
    const boxH = lines.length * 13 + 30;
    y = ensureSpace(boxH + 14, y + 8);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentW, boxH, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(29, 78, 216);
    doc.text(isEn ? 'TECHNICAL RECOMMENDATION' : 'RECOMENDACIÓN TÉCNICA', margin + 14, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, margin + 14, y + 31);
    y += boxH + 14;
  }

  // Notes Box
  if (data.notes?.trim()) {
    const lines = doc.splitTextToSize(data.notes.trim(), contentW - 28);
    const boxH = lines.length * 13 + 28;
    y = ensureSpace(boxH + 14, y + 6);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentW, boxH, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(isEn ? 'NOTES & REQUIREMENTS' : 'NOTAS Y REQUERIMIENTOS', margin + 14, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, margin + 14, y + 30);
    y += boxH + 14;
  }

  // Payment Terms Block
  y = ensureSpace(84, y + 10);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, margin + contentW, y);
  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isEn ? 'Payment Terms & Next Steps' : 'Condiciones de Pago y Próximos Pasos',
    margin,
    y
  );
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(71, 85, 105);
  const terms = isEn
    ? [
        '• Payment scheme: 50% upon project kickoff and 50% prior to final publication.',
        '• Accepted methods: SINPE Móvil, USD/CRC bank transfer, or card payment link.',
        '• Validity: Preliminary commercial estimate valid for 15 calendar days.',
      ]
    : [
        '• Esquema de pago: 50% al iniciar el proyecto y 50% contra entrega antes de publicar.',
        '• Métodos aceptados: SINPE Móvil, transferencia bancaria USD/CRC o enlace con tarjeta.',
        '• Vigencia: Estimado comercial preliminar válido por 15 días calendario.',
      ];
  terms.forEach((t) => {
    doc.text(t, margin, y);
    y += 13;
  });

  // Footer
  const footerY = pageH - 36;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 12, pageW - margin, footerY - 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(11, 18, 32);
  doc.text('Berman Estudio Digital', margin, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  const contactText = [
    data.whatsappNumber ? `WhatsApp: +${data.whatsappNumber}` : '',
    data.contactEmail || '',
  ]
    .filter(Boolean)
    .join('  ·  ');
  doc.text(contactText || 'Guanacaste, Costa Rica', pageW - margin, footerY, { align: 'right' });

  const slug = refCode.toLowerCase();
  doc.save(`propuesta-berman-estudio-${slug}.pdf`);
}
