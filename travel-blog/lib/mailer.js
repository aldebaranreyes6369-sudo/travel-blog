// Envia correos usando la API de Resend (https://resend.com).
// Usa fetch nativo de Node (disponible desde Node 18), asi que no
// necesita ninguna libreria adicional instalada.

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Explorando el mundo <onboarding@resend.dev>';
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function enviarCorreo({ to, subject, html }) {
  if (!RESEND_API_KEY) {
    console.warn(
      `[correo] RESEND_API_KEY no esta configurada. No se envio el correo "${subject}" a ${to}.` +
      ` Agrega RESEND_API_KEY en tu .env para activar el envio real.`
    );
    return { simulado: true };
  }

  const respuesta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    }),
  });

  if (!respuesta.ok) {
    const texto = await respuesta.text();
    throw new Error(`Resend respondio con error (${respuesta.status}): ${texto}`);
  }

  return respuesta.json();
}

async function enviarRecuperacionContrasena(email, nombre, token) {
  const link = `${BASE_URL}/restablecer/${token}`;
  return enviarCorreo({
    to: email,
    subject: 'Recupera tu contraseña — Explorando el mundo',
    html: `
      <p>Hola ${nombre},</p>
      <p>Recibimos una solicitud para restablecer tu contraseña. Este enlace es valido por 1 hora:</p>
      <p><a href="${link}">${link}</a></p>
      <p>Si tu no pediste esto, puedes ignorar este correo.</p>
    `,
  });
}

async function enviarNotificacionNuevoDestino(nombrePais, destinatarios) {
  if (!destinatarios || destinatarios.length === 0) return;
  const link = `${BASE_URL}/destinos`;
  return enviarCorreo({
    to: destinatarios,
    subject: `Nuevo destino agregado: ${nombrePais}`,
    html: `
      <p>¡Hay fotos nuevas!</p>
      <p>Se acaba de agregar <strong>${nombrePais}</strong> al blog de viajes.</p>
      <p><a href="${link}">Ver todos los destinos</a></p>
    `,
  });
}

module.exports = { enviarCorreo, enviarRecuperacionContrasena, enviarNotificacionNuevoDestino };
