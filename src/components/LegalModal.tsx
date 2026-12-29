import { ShieldCheck, FileText, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

export type LegalTab = 'privacy' | 'terms';

interface LegalModalProps {
  open: boolean;
  tab: LegalTab;
  contactEmail: string;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({
  open,
  tab,
  contactEmail,
  onChangeTab,
  onClose,
}: LegalModalProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Privacy policy and terms' : 'Política de privacidad y términos'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeTab('privacy')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'privacy'
                  ? 'bg-[#0B1220] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{isEn ? 'Privacy Policy' : 'Privacidad'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('terms')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'terms'
                  ? 'bg-[#0B1220] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{isEn ? 'Terms of Service' : 'Términos'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Cerrar'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6 text-sm leading-relaxed text-slate-600 sm:px-6 space-y-4">
          {tab === 'privacy' ? (
            isEn ? (
              <>
                <h2 className="text-xl font-bold text-slate-900">Privacy Policy</h2>
                <p className="text-xs text-slate-500">
                  Berman Estudio Digital (Estudio Berman Creaciones) · Last updated: December 2026
                </p>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">1. Data we collect</h3>
                  <p>
                    When you request a quote, book a discovery call, message our Gemini assistant, or submit our contact form, we may collect your name, email address, phone/WhatsApp number, company name, project goals, and preferred meeting date. We also record anonymous technical analytics (traffic source, device category, browser, and time on page) to improve site usability and campaign attribution.
                  </p>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">2. How we use your information</h3>
                  <p>
                    Your details are used strictly to prepare project estimates, send booking confirmation emails, follow up via WhatsApp or email, and deliver requested digital services. We never sell or rent your personal data to third parties.
                  </p>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">3. Security & public schedule privacy</h3>
                  <p>
                    Lead submissions, quotes, and appointment records are protected with authenticated access controls restricted to authorized studio staff. Only non-personal busy time markers are checked by the public calendar so no visitor can see another client&apos;s name, email, or phone number.
                  </p>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">4. Your rights & contact</h3>
                  <p>
                    You may request access, correction, or deletion of your personal data at any time by writing to{' '}
                    <a
                      href={`mailto:${contactEmail}`}
                      className="font-mono text-[#1D4ED8] hover:underline"
                    >
                      {contactEmail}
                    </a>
                    .
                  </p>
                </section>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold text-slate-900">Política de Privacidad</h2>
                <p className="text-xs text-slate-500">
                  Berman Estudio Digital (Estudio Berman Creaciones) · Última actualización: diciembre 2026
                </p>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">1. Datos que recopilamos</h3>
                  <p>
                    Cuando solicitas una cotización, agendas una reunión, utilizas nuestro asistente Gemini o envías el formulario de contacto, podemos recopilar tu nombre, correo electrónico, número de WhatsApp o teléfono, empresa, detalles del proyecto y horario preferido. También registramos analítica técnica anónima (origen de visita, tipo de dispositivo, navegador y tiempo en página) para mejorar la experiencia del sitio.
                  </p>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">2. Uso de la información</h3>
                  <p>
                    Utilizamos tus datos exclusivamente para preparar propuestas y estimados, enviar la confirmación automática de tu cita por correo, dar seguimiento por WhatsApp o correo y ejecutar los servicios contratados. No vendemos ni cedemos datos personales a terceros.
                  </p>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">3. Seguridad y privacidad de agenda</h3>
                  <p>
                    Los datos de leads, cotizaciones y citas se almacenan con reglas de acceso autenticadas restringidas únicamente al equipo autorizado del estudio. El calendario público solo consulta marcadores de horario ocupado sin nombres, correos ni teléfonos de otros clientes.
                  </p>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">4. Derechos y contacto</h3>
                  <p>
                    Puedes solicitar acceso, rectificación o eliminación de tus datos en cualquier momento escribiendo a{' '}
                    <a
                      href={`mailto:${contactEmail}`}
                      className="font-mono text-[#1D4ED8] hover:underline"
                    >
                      {contactEmail}
                    </a>
                    .
                  </p>
                </section>
              </>
            )
          ) : isEn ? (
            <>
              <h2 className="text-xl font-bold text-slate-900">Terms of Service</h2>
              <p className="text-xs text-slate-500">
                Berman Estudio Digital (Estudio Berman Creaciones) · Last updated: December 2026
              </p>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">1. Estimates & proposals</h3>
                <p>
                  Prices displayed in the instant quote calculator are non-binding reference estimates in USD (with approximate CRC conversion). Final scope, schedule, and pricing are confirmed in a formal written proposal after reviewing your project details.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">2. Payments & schedule</h3>
                <p>
                  Standard projects follow a 50% upfront deposit to reserve production time and 50% upon approved delivery prior to public launch. Maintenance plans renew monthly, quarterly, or annually according to the selected billing cycle.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">3. Client content & domains</h3>
                <p>
                  Clients retain ownership of their custom domain name, trademarks, photography, and copy. Timely feedback and asset delivery help keep launch timelines on track.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">4. Rescheduling appointments</h3>
                <p>
                  Discovery calls may be rescheduled or cancelled by replying to your confirmation email or messaging us on WhatsApp at least a few hours in advance so the slot can be freed for other clients.
                </p>
              </section>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-900">Términos y Condiciones</h2>
              <p className="text-xs text-slate-500">
                Berman Estudio Digital (Estudio Berman Creaciones) · Última actualización: diciembre 2026
              </p>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">1. Cotizaciones y estimados</h3>
                <p>
                  Los montos mostrados en el cotizador automático son estimados referenciales en USD (con conversión aproximada a colones CRC). El alcance definitivo, plazo y precio final se confirman en una propuesta formal por escrito tras revisar tus requerimientos.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">2. Pagos y entregas</h3>
                <p>
                  Los proyectos web y aplicaciones suelen trabajarse con 50% de adelanto para reservar agenda de desarrollo y 50% contra entrega aprobada antes de la publicación. Los planes de mantenimiento se facturan de forma mensual, trimestral o anual según el ciclo elegido.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">3. Dominios y contenido del cliente</h3>
                <p>
                  El dominio propio, logotipos, fotografías y textos entregados permanecen siempre bajo propiedad del cliente. La entrega oportuna de insumos y revisiones permite cumplir con los tiempos estimados de lanzamiento.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">4. Reprogramación de citas</h3>
                <p>
                  Si necesitas cambiar o cancelar tu reunión inicial, puedes avisarnos respondiendo al correo de confirmación o escribiendo por WhatsApp con anticipación para liberar el horario.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 text-right sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            {isEn ? 'Close' : 'Cerrar'}
          </button>
        </div>
      </div>
    </div>
  );
}
