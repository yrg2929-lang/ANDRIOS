const db = require('./_db');
module.exports = async (req, res) => {
  const codigo = String(req.query.c || '').toUpperCase();
  res.setHeader('Cache-Control', 'no-store');
  const [t] = await db('tarjetas?select=destino&codigo=eq.' + encodeURIComponent(codigo));
  if (t && t.destino) return res.redirect(302, t.destino);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(404).send('<meta name="viewport" content="width=device-width"><h2>Esta tarjeta aún no está configurada.</h2>');
};
