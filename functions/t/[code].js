import db from '../_db.js';
export async function onRequest({ params, env }) {
  const codigo = String(params.code || '').toUpperCase();
  const [t] = await db(env, 'tarjetas?select=destino&codigo=eq.' + encodeURIComponent(codigo));
  if (t && t.destino)
    return new Response(null, { status: 302, headers: { Location: t.destino, 'Cache-Control': 'no-store' } });
  return new Response('<meta name="viewport" content="width=device-width"><h2>Esta tarjeta aún no está configurada.</h2>',
    { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
