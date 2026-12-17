const crypto = require('crypto');
const db = require('./_db');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');

module.exports = async (req, res) => {
  try {
    const { clave = '', accion, codigo, destino, nombre, cantidad, para } = req.body || {};
    const admin = !!process.env.ADMIN_KEY && clave === process.env.ADMIN_KEY;
    let yo = null;
    if (!admin) {
      [yo] = await db('revendedores?select=nombre&clave_hash=eq.' + hash(clave));
      if (!yo) return res.status(401).json({ error: 'Clave incorrecta' });
    }
    const mias = yo ? '&revendedor=eq.' + encodeURIComponent(yo.nombre) : '';

    if (accion === 'ver') {
      const tarjetas = [];
      for (let desde = 0; ; desde += 1000) {
        const parte = await db(`tarjetas?select=*&order=id&limit=1000&offset=${desde}${mias}`);
        tarjetas.push(...parte);
        if (parte.length < 1000) break;
      }
      return res.json({ admin, tarjetas });
    }

    if (accion === 'guardar') {
      let url = String(destino || '').trim();
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (url) url = new URL(url).href;
      const cambiadas = await db('tarjetas?codigo=eq.' + encodeURIComponent(codigo) + mias, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ destino: url })
      });
      if (!cambiadas.length) return res.status(403).json({ error: 'Esa tarjeta no es tuya' });
      return res.json({ destino: url });
    }

    if (!admin) return res.status(403).json({ error: 'Sin permiso' });

    if (accion === 'revendedor') {
      if (!nombre) return res.status(400).json({ error: 'Falta el nombre' });
      const nueva = crypto.randomBytes(8).toString('hex');
      await db('revendedores', { method: 'POST', body: JSON.stringify({ nombre, clave_hash: hash(nueva) }) });
      return res.json({ nueva });
    }

    if (accion === 'crear') {
      if (!(cantidad >= 1 && cantidad <= 200)) return res.status(400).json({ error: 'Pon de 1 a 200' });
      await db('rpc/crear_tarjetas', { method: 'POST', body: JSON.stringify({ n: cantidad, para: para || null }) });
      return res.json({ ok: true });
    }
    res.status(400).json({ error: 'Acción desconocida' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo. Revisa que el nombre del revendedor exista y no esté repetido.' });
  }
};
