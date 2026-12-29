import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { TEAM_MEMBERS } from '../lib/siteData';
import { buildWhatsAppUrl, trackEvent } from '../lib/analytics';
import { TEAM_TRANSLATIONS_EN, UI_COPY, useLanguage } from '../lib/i18n';
import { ScrollReveal } from './ScrollReveal';

interface AboutTeamSectionProps {
  onNavigateToSection: (sectionId: string) => void;
}

export function AboutTeamSection({ onNavigateToSection }: AboutTeamSectionProps) {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang].about;

  return (
    <section
      id="nosotros"
      className="py-16 sm:py-20 lg:py-28 bg-[#F6F8FB] border-t border-slate-200/80"
    >
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        {/* Encabezado e historia: Sobre nosotros */}
        <ScrollReveal className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#1D4ED8]">{copy.eyebrow}</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {copy.title}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
              {copy.descriptionPrefix}
              <strong className="font-semibold text-slate-900">Berman Estudio Digital</strong>
              {copy.descriptionSuffix}
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-4 border-t border-slate-300/80 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <p className="text-[11px] font-medium text-slate-500">{copy.hqLabel}</p>
              <p className="mt-1 text-sm font-bold text-slate-900">{copy.hqVal}</p>
              <p className="text-xs text-slate-500">{copy.hqSub}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">{copy.focusLabel}</p>
              <p className="mt-1 text-sm font-bold text-slate-900">{copy.focusVal}</p>
              <p className="text-xs text-slate-500">{copy.focusSub}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">{copy.careLabel}</p>
              <p className="mt-1 text-sm font-bold text-slate-900">{copy.careVal}</p>
              <p className="text-xs text-slate-500">{copy.careSub}</p>
            </div>
          </div>
        </ScrollReveal>

        {/* Tarjetas editoriales del equipo */}
        <div className="mt-14 grid gap-8 md:grid-cols-2">
          {TEAM_MEMBERS.map((member, idx) => {
            const en = lang === 'en' ? TEAM_TRANSLATIONS_EN[member.id] : undefined;
            const role = en?.role || member.role;
            const area = en?.area || member.area;
            const bio = en?.bio || member.bio;
            const focus = en?.focus || member.focus;

            const waUrl = buildWhatsAppUrl(
              member.whatsappNumber,
              lang === 'en'
                ? `Hi ${member.name}, I found Berman Estudio Digital and would like to discuss a web project.`
                : member.waMessage
            );
            const mailHref = `mailto:${member.email}?subject=${encodeURIComponent(
              `${lang === 'en' ? 'Inquiry for' : 'Consulta para'} ${member.name} — Berman Estudio Digital`
            )}`;

            return (
              <ScrollReveal key={member.id} delayMs={idx * 100} className="flex min-w-0">
                <article className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow duration-200 hover:shadow-md xl:flex-row">
                  <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-[#0B1220] xl:aspect-auto xl:w-[270px] 2xl:w-[320px] xl:min-h-[410px]">
                    <img
                      src={member.photo}
                      alt={member.photoAlt}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full ${member.photoClassName}`}
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1D4ED8]">{area}</p>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                        {member.location}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{role}</p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 break-words">
                      {bio}
                    </p>

                    <p className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 break-words">
                      {focus.join(' · ')}
                    </p>

                    {/* Contacto directo */}
                    <div className="mt-auto pt-5 flex flex-col gap-2.5">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          void trackEvent(
                            'whatsapp_click',
                            `Equipo: ${member.name}`,
                            'whatsappClicks'
                          )
                        }
                        className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                      >
                        <span className="inline-flex items-center gap-2 whitespace-nowrap">
                          <MessageCircle className="h-4 w-4 shrink-0" />
                          <span>WhatsApp</span>
                        </span>
                        <span className="font-mono tabular-nums whitespace-nowrap">
                          {member.phoneDisplay}
                        </span>
                      </a>

                      <a
                        href={`tel:+${member.whatsappNumber}`}
                        className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF]"
                      >
                        <span className="inline-flex items-center gap-2 whitespace-nowrap">
                          <Phone className="h-3.5 w-3.5 shrink-0" />
                          <span>{copy.directCall}</span>
                        </span>
                        <span className="font-mono tabular-nums whitespace-nowrap opacity-95">
                          {member.phoneDisplay}
                        </span>
                      </a>

                      <a
                        href={mailHref}
                        onClick={() =>
                          void trackEvent('email_click', `Equipo: ${member.name}`, 'emailClicks')
                        }
                        className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-700 transition-colors hover:bg-slate-100"
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                          <span className="break-all font-medium">{member.email}</span>
                        </span>
                        <span className="font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
                          {copy.writeEmail}
                        </span>
                      </a>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Franja discreta de conexión con portafolio y cotizador */}
        <ScrollReveal delayMs={120}>
          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700">{copy.bannerText}</p>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateToSection('portafolio')}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                {copy.viewPortfolio}
              </button>
              <button
                type="button"
                onClick={() => onNavigateToSection('cotizador')}
                className="rounded-lg bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                {copy.quoteWithUs}
              </button>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
