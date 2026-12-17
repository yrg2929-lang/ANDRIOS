const KEY = process.env.SUPABASE_SECRET_KEY;
module.exports = async (ruta, opciones = {}) => {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', ...opciones.headers };
  if (KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + KEY;
  const r = await fetch(process.env.SUPABASE_URL + '/rest/v1/' + ruta, { ...opciones, headers });
  const texto = await r.text();
  if (!r.ok) throw new Error(texto);
  return texto ? JSON.parse(texto) : null;
};
