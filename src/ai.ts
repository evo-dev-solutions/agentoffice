// Optional real-AI layer: rewrites selected agent messages with Claude, using the user's own key.
// The workflow stays simulated; only the wording of some messages comes from the model.

export interface AiSettings {
  provider: 'sim' | 'anthropic';
  key: string;
  model: string;
  remember: boolean;
}

export const DEFAULT_MODEL = 'claude-haiku-5-5';
export const MAX_CALLS = 24;
const SESSION_KEY = 'agentoffice:ai';

export function loadAi(): AiSettings {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const o = JSON.parse(raw) as Partial<AiSettings>;
      if (o.provider === 'anthropic' && typeof o.key === 'string')
        return {
          provider: 'anthropic',
          key: o.key,
          model: typeof o.model === 'string' && o.model ? o.model : DEFAULT_MODEL,
          remember: true,
        };
    }
  } catch {
    /* ignore */
  }
  return { provider: 'sim', key: '', model: DEFAULT_MODEL, remember: false };
}

export function saveAi(s: AiSettings): void {
  try {
    if (s.provider === 'anthropic' && s.remember) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export interface AiRequest {
  role: string;
  name: string;
  project: string;
  event: string;
  draft: string;
  lang: 'en' | 'fr';
}

export function prompt(r: AiRequest): string {
  return [
    `You are ${r.name}, the ${r.role} in a small software team building "${r.project}".`,
    `Write the chat message you would post for this event: ${r.event}.`,
    `A plain draft of the message is: "${r.draft}".`,
    `Reply with the message only: one or two short sentences, natural and specific, no emoji, no quotes,`,
    r.lang === 'fr' ? 'in French.' : 'in English.',
  ].join(' ');
}

export async function complete(s: AiSettings, r: AiRequest, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': s.key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model: s.model, max_tokens: 120, messages: [{ role: 'user', content: prompt(r) }] }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = data.content?.find((c) => c.type === 'text')?.text?.trim();
  if (!text) throw new Error('empty answer');
  return text.slice(0, 400);
}

/** Message keys worth sending to the model (the rest stay templated to keep calls low). */
export const AI_KEYS = new Set([
  'msg.kickoff',
  'msg.story',
  'msg.design',
  'msg.question',
  'msg.answer',
  'msg.bug',
  'msg.changes',
  'msg.done',
]);
