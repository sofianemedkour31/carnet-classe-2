// Client minimal pour l'API Albert (DINUM) — compatible OpenAI.
// La clé ne quitte jamais le serveur : elle est lue dans les variables d'environnement.

const BASE = (process.env.ALBERT_BASE_URL || 'https://albert.api.etalab.gouv.fr/v1').replace(/\/$/, '');

export const config = {
  get key() { return process.env.ALBERT_API_KEY || ''; },
  // Alias stables d'Albert : ils suivent les migrations de modèles (cf. calendrier des migrations).
  get chatModel() { return process.env.ALBERT_CHAT_MODEL || 'openweight-medium'; },
  get embedModel() { return process.env.ALBERT_EMBED_MODEL || 'openweight-embeddings'; },
  base: BASE,
};

async function call(path, body, { timeout = 30000 } = {}) {
  if (!config.key) throw Object.assign(new Error('ALBERT_API_KEY absente'), { code: 'NO_KEY' });
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      const err = new Error(`Albert ${res.status} : ${text.slice(0, 300)}`);
      err.status = res.status;
      throw err;
    }
    return text ? JSON.parse(text) : {};
  } finally {
    clearTimeout(t);
  }
}

export async function listerModeles() {
  const r = await call('/models');
  return (r.data || []).map((m) => ({ id: m.id, type: m.type, aliases: m.aliases || [] }));
}

export async function embeddings(textes) {
  const out = [];
  // bge-m3 sur Albert : 64 textes maximum par lot
  for (let i = 0; i < textes.length; i += 64) {
    const lot = textes.slice(i, i + 64);
    const r = await call('/embeddings', { model: config.embedModel, input: lot });
    const data = [...(r.data || [])].sort((a, b) => a.index - b.index);
    out.push(...data.map((d) => d.embedding));
  }
  return out;
}

export async function chatJSON(messages, { maxTokens = 1500, temperature = 0.1 } = {}) {
  const base = { model: config.chatModel, messages, temperature, max_tokens: maxTokens, stream: false };
  let r;
  try {
    r = await call('/chat/completions', { ...base, response_format: { type: 'json_object' } });
  } catch (e) {
    // Certains modèles refusent response_format : on retente sans, le prompt exige déjà du JSON.
    if (e.status === 400 || e.status === 422) r = await call('/chat/completions', base);
    else throw e;
  }
  const content = r.choices?.[0]?.message?.content || '';
  return { data: extraireJSON(content), model: r.model || config.chatModel, usage: r.usage };
}

export function extraireJSON(txt) {
  const s = String(txt).replace(/```(?:json)?/gi, '').trim();
  try { return JSON.parse(s); } catch { /* on cherche le premier objet */ }
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch { /* ignore */ }
  }
  throw new Error('Réponse du modèle illisible (JSON attendu)');
}

export function cosinus(a, b) {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return d / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
