import consulta from '../_db.js';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export async function onRequest({ request, env }) {
  const json = (datos, status = 200) => Response.json(datos, { status });
  const db = (ruta, opciones) => consulta(env, ruta, opciones);
  try {
    const { clave = '', accion, codigo, destino, nombre, cantidad, para } = (await request.json().catch(() => null)) || {};
    const admin = !!env.ADMIN_KEY && clave === env.ADMIN_KEY;
    let yo = null;
    if (!admin) {
      [yo] = await db('revendedores?select=nombre&clave_hash=eq.' + await hash(clave));
      if (!yo) return json({ error: 'Clave incorrecta' }, 401);
    }
    const mias = yo ? '&revendedor=eq.' + encodeURIComponent(yo.nombre) : '';

    if (accion === 'ver') {
      const tarjetas = [];
      for (let desde = 0; ; desde += 1000) {
        const parte = await db(`tarjetas?select=*&order=id&limit=1000&offset=${desde}${mias}`);
        tarjetas.push(...parte);
        if (parte.length < 1000) break;
      }
      return json({ admin, tarjetas });
    }

    if (accion === 'guardar') {
      let url = String(destino || '').trim();
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (url) url = new URL(url).href;
      const cambiadas = await db('tarjetas?codigo=eq.' + encodeURIComponent(codigo) + mias, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ destino: url })
      });
      if (!cambiadas.length) return json({ error: 'Esa tarjeta no es tuya' }, 403);
      return json({ destino: url });
    }

    if (!admin) return json({ error: 'Sin permiso' }, 403);

    if (accion === 'revendedor') {
      if (!nombre) return json({ error: 'Falta el nombre' }, 400);
      const nueva = hex(crypto.getRandomValues(new Uint8Array(8)));
      await db('revendedores', { method: 'POST', body: JSON.stringify({ nombre, clave_hash: await hash(nueva) }) });
      return json({ nueva });
    }

    if (accion === 'crear') {
      if (!(cantidad >= 1 && cantidad <= 200)) return json({ error: 'Pon de 1 a 200' }, 400);
      await db('rpc/crear_tarjetas', { method: 'POST', body: JSON.stringify({ n: cantidad, para: para || null }) });
      return json({ ok: true });
    }
    return json({ error: 'Acción desconocida' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String(e.cause || e.message) }, 500);
  }
}
