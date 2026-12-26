// Comprueba una clave API contra su proveedor antes de guardarla.
const URLS = {
  anthropic: 'https://api.anthropic.com/v1/models', openai: 'https://api.openai.com/v1/models',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/models', xai: 'https://api.x.ai/v1/models',
  deepseek: 'https://api.deepseek.com/models', openrouter: 'https://openrouter.ai/api/v1/key',
  huggingface: 'https://huggingface.co/api/whoami-v2', moonshot: 'https://api.moonshot.ai/v1/models',
  glm: 'https://api.z.ai/api/paas/v4/models', minimax: 'https://api.minimax.io/v1/models',
};

export async function verificarClave(provider, key, baseUrl, pedir = fetch) {
  const url = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/models` : URLS[provider];
  if (!url) throw new Error('No puedo verificar claves de este proveedor, así que no la guardé.');
  const estado = async (k) => {
    const headers = provider === 'anthropic' ? { 'x-api-key': k, 'anthropic-version': '2023-06-01' }
      : provider === 'gemini' ? { 'x-goog-api-key': k } : { authorization: `Bearer ${k}` };
    try { return (await pedir(url, { headers, signal: AbortSignal.timeout(15000) })).status; }
    catch { throw new Error('No pude conectar con el proveedor. La clave no se guardó; inténtalo de nuevo.'); }
  };
  const s = await estado(key);
  if ([400, 401, 403].includes(s)) throw new Error(`Clave rechazada (error ${s}). No se guardó.`);
  if (s === 402 || s === 429) return 'Clave guardada, pero la cuenta no tiene crédito o llegó a su límite.';
  if (s < 200 || s >= 300) throw new Error(`No se pudo verificar (error ${s}). No se guardó.`);
  // Control: si una clave inventada también pasa, esta dirección no comprueba nada.
  const falsa = await estado('clave-falsa-de-control');
  if (falsa >= 200 && falsa < 300) throw new Error('Este proveedor no permite verificar la clave, así que no la guardé.');
  return 'Clave verificada y guardada.';
}
