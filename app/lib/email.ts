import { Resend } from "resend";

// Order confirmation email via Resend. No-ops if RESEND_API_KEY isn't set
// yet — same graceful-degradation pattern as isStripeConfigured, so the
// checkout flow keeps working before the user has a Resend account.
const RESEND_API_KEY = process.env.RESEND_API_KEY;
export const isResendConfigured = !!RESEND_API_KEY;
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;
// Fallback is the real verified sending domain — the old placeholder
// (smartprintai.app) was a domain nobody owns, so a missing env var meant
// silently undeliverable mail instead of an obvious failure.
const FROM = process.env.RESEND_FROM_EMAIL || "SmartPrint AI <sales@smartprint-ai.com>";

export interface OrderConfirmationEmailInput {
  to: string;
  orderId: string;
  fullName: string;
  quantity: string;
  totalUsd: number;
  shipAddress: string;
  shipCity: string;
  shipState: string;
  shipZip: string;
  frontImageUrl?: string | null;
  backImageUrl?: string | null;
  pdfUrl?: string | null;
}

export async function sendOrderConfirmationEmail(input: OrderConfirmationEmailInput): Promise<void> {
  if (!resend) return;
  try {
    await resend.emails.send({ from: FROM, to: input.to, subject: `Pedido confirmado #${input.orderId.slice(0, 8).toUpperCase()} — SmartPrint AI`, html: buildHtml(input) });
  } catch (err) {
    console.error("sendOrderConfirmationEmail error:", err instanceof Error ? err.message : err);
  }
}

function buildHtml(input: OrderConfirmationEmailInput): string {
  const downloads = [
    input.frontImageUrl ? `<a href="${input.frontImageUrl}" style="color:#E8590C">Diseño frontal</a>` : "",
    input.backImageUrl ? `<a href="${input.backImageUrl}" style="color:#E8590C">Diseño trasero</a>` : "",
    input.pdfUrl ? `<a href="${input.pdfUrl}" style="color:#E8590C">PDF para imprimir</a>` : "",
  ].filter(Boolean).join(" &middot; ");

  const orderNumber = input.orderId.slice(0, 8).toUpperCase();

  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#172A48">
      <h2 style="color:#172A48">¡Gracias por tu pedido, ${input.fullName}!</h2>
      <p>Tu pedido fue confirmado y ya está en preparación.</p>

      <div style="background:#FFF4ED;border:1px solid #FBD5BD;border-radius:12px;padding:16px;margin:18px 0;text-align:center">
        <div style="font-size:11px;color:#9A5B33;letter-spacing:1.5px;text-transform:uppercase">Número de orden</div>
        <div style="font-size:24px;font-weight:800;color:#E8590C;margin:4px 0 10px">#${orderNumber}</div>
        <div style="font-size:11px;color:#9A5B33;letter-spacing:1.5px;text-transform:uppercase">Total pagado</div>
        <div style="font-size:20px;font-weight:800;color:#172A48">$${input.totalUsd.toFixed(2)} USD</div>
      </div>

      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:6px 0;color:#64748B">Cantidad</td><td style="padding:6px 0;text-align:right">${input.quantity} tarjetas</td></tr>
        <tr><td style="padding:6px 0;color:#64748B">Envío a</td><td style="padding:6px 0;text-align:right">${input.shipAddress}, ${input.shipCity}, ${input.shipState} ${input.shipZip}</td></tr>
      </table>

      ${downloads ? `<p>Tus archivos finales:<br/>${downloads}</p>` : `<p>Tu diseño final se está generando — te avisaremos por este medio cuando esté listo para descargar.</p>`}

      <div style="background:#F1F6FE;border:1px solid #C9DDF8;border-radius:12px;padding:14px 16px;margin:18px 0">
        <div style="font-weight:700;margin-bottom:6px">📬 Te mantendremos informado</div>
        <div style="font-size:13px;line-height:1.7;color:#334155">
          Te avisaremos por este mismo correo del <strong>estado de tu orden</strong> en cada etapa
          (diseño, impresión y envío), y te enviaremos tu <strong>número de rastreo</strong>
          en cuanto tu pedido salga de nuestras instalaciones.
          Guarda tu número de orden <strong>#${orderNumber}</strong> para cualquier consulta.
        </div>
      </div>

      <p style="color:#94A3B8;font-size:12px;margin-top:24px">SmartPrint AI</p>
    </div>
  `;
}

export interface SignupConfirmationEmailInput {
  to: string;
  fullName: string;
  confirmUrl: string;
}

/**
 * Delivers the account-confirmation link ourselves instead of letting
 * Supabase's built-in mailer do it — that one is rate-limited to a handful
 * of messages an hour and would start refusing real customers.
 */
export async function sendSignupConfirmationEmail(input: SignupConfirmationEmailInput): Promise<void> {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM,
      to: input.to,
      subject: "Confirma tu cuenta — SmartPrint AI",
      html: buildSignupHtml(input),
    });
  } catch (err) {
    console.error("sendSignupConfirmationEmail error:", err instanceof Error ? err.message : err);
  }
}

function buildSignupHtml(input: SignupConfirmationEmailInput): string {
  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#172A48">
      <h2 style="color:#172A48">¡Bienvenido, ${input.fullName}!</h2>
      <p>Solo falta un paso: confirma tu correo para activar tu cuenta.</p>

      <p style="text-align:center;margin:26px 0">
        <a href="${input.confirmUrl}"
           style="background:#E8590C;color:#fff;text-decoration:none;font-weight:700;
                  padding:14px 28px;border-radius:12px;display:inline-block">
          Confirmar mi cuenta
        </a>
      </p>

      <p style="font-size:12px;color:#64748B">
        Si no creaste esta cuenta, ignora este mensaje y no pasará nada.
      </p>
      <p style="color:#94A3B8;font-size:12px;margin-top:24px">SmartPrint AI</p>
    </div>
  `;
}
