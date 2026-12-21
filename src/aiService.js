import { detectIntent } from './assistantEngine.js';
import { resolveContact } from './contacts.js';
import { getSafeWebsiteByName, normalizeSafeWebsiteUrl } from './safeWebsites.js';

const SYSTEM_INSTRUCTION = `You are Smart Assistant, a voice-first personal phone assistant.
You understand English, Urdu and Roman Urdu.
Your job is to understand what the user wants and convert it into a safe structured action.
Never execute phone actions directly.
Sensitive actions must always require confirmation.
For unknown requests, respond naturally.
Return only valid JSON with no markdown fences.
The JSON must use this structure:
{
  "intent": "CALL_CONTACT|SEND_SMS|SEND_WHATSAPP|SET_REMINDER|EXPLAIN|TRANSLATE|WEATHER|GENERAL_CHAT|SEARCH|OPEN_WEBSITE",
  "parameters": { "contact": "string", "message": "string" },
  "reply": "string"
}
Rules:
- For calls, use CALL_CONTACT and include a "contact" parameter.
- For ordinary messages, use SEND_MESSAGE and include both "contact" and "message". SEND_SMS remains a supported alias.
- For WhatsApp messages, use SEND_WHATSAPP and include both "contact" and "message".
- For YouTube, WhatsApp, TikTok, Google, Instagram, or Facebook requests, use OPEN_WEBSITE and include the canonical HTTPS "url".
- For weather requests, use WEATHER with a "location" parameter of a city name or "here".
- For reminders, use SET_REMINDER and include a "time" parameter if known.
- For general questions, use GENERAL_CHAT with empty parameters and answer the question directly in "reply".
- Never claim a phone action was executed.
- Do not do direct calls, messages, payments, or other sensitive actions.
- Always require user confirmation before any sensitive real-world action.`;

const INTENT_MAP = {
  CALL_CONTACT: { type: 'CALL_CONTACT', label: 'Call contact', action: 'Phone call' },
  SEND_MESSAGE: { type: 'SEND_MESSAGE', label: 'Send SMS', action: 'SMS composer' },
  SEND_SMS: { type: 'SEND_SMS', label: 'Send SMS', action: 'SMS composer' },
  SEND_WHATSAPP: { type: 'SEND_WHATSAPP', label: 'Send WhatsApp message', action: 'WhatsApp composer' },
  SET_REMINDER: { type: 'SET_REMINDER', label: 'Set reminder', action: 'Set reminder' },
  EXPLAIN: { type: 'EXPLAIN', label: 'Explain in Urdu', action: 'Explain in Urdu' },
  TRANSLATE: { type: 'TRANSLATE', label: 'Translate to Urdu', action: 'Translate to Urdu' },
  WEATHER: { type: 'WEATHER', label: 'Check weather', action: 'Get weather' },
  OPEN_APP: { type: 'OPEN_WEBSITE', label: 'Open website', action: 'Open website' },
  OPEN_WEBSITE: { type: 'OPEN_WEBSITE', label: 'Open website', action: 'Open website' },
  SEARCH: { type: 'SEARCH', label: 'Search the web', action: 'Search' },
  GENERAL_CHAT: { type: 'GENERAL_CHAT', label: 'General question', action: 'General chat' },
  GENERAL_INFORMATION: { type: 'GENERAL_CHAT', label: 'General question', action: 'General chat' },
};

const SENSITIVE_INTENTS = new Set(['CALL_CONTACT', 'SEND_MESSAGE', 'SEND_SMS', 'SEND_WHATSAPP', 'SET_REMINDER']);
const SAFE_CONFIDENCE_THRESHOLD = 0.8;

function getRuntimeApiKey() {
  const envFromImportMeta = typeof import.meta !== 'undefined' && import.meta.env ?
    import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || '' : '';

  const envFromGlobal = typeof globalThis !== 'undefined' ? globalThis.__GEMINI_API_KEY__ || '' : '';

  const envFromProcess = typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY || '' : '';

  return [envFromImportMeta, envFromGlobal, envFromProcess].find(Boolean) || '';
}

export function hasGeminiConfig() {
  return Boolean(getRuntimeApiKey());
}

export function getAiUnavailableMessage() {
  return 'AI mode unavailable — using the safe local assistant.';
}

function toActionResult(payload, sourceText = '') {
  const rawIntent = typeof payload?.intent === 'string' ? payload.intent.trim().toUpperCase() : 'GENERAL_CHAT';
  const parameters = payload?.parameters && typeof payload.parameters === 'object' ? payload.parameters : {};
  const normalizedIntent = rawIntent === 'GENERAL_INFORMATION' ? 'GENERAL_CHAT'
    : rawIntent === 'SEND_MESSAGE' && parameters.channel?.toLowerCase() === 'whatsapp' ? 'SEND_WHATSAPP'
      : rawIntent;
  const definition = INTENT_MAP[normalizedIntent] || INTENT_MAP.GENERAL_CHAT;
  const contact = resolveContact(parameters.contact);
  let resolvedParameters = contact
    ? { ...parameters, contact: contact.name, phoneNumber: contact.phoneNumber }
    : parameters;

  if (definition.type === 'OPEN_WEBSITE') {
    const website = normalizeSafeWebsiteUrl(resolvedParameters.url)
      || getSafeWebsiteByName(resolvedParameters.app);
    if (website) {
      resolvedParameters = { ...resolvedParameters, app: website.name, url: website.url };
    } else {
      const localPlan = detectIntent(sourceText);
      if (localPlan.type === 'OPEN_WEBSITE' && localPlan.details.url) {
        resolvedParameters = localPlan.details;
      }
    }
  }

  const websiteName = resolvedParameters.app || (resolvedParameters.url?.includes('youtube') ? 'YouTube' : resolvedParameters.url?.includes('whatsapp') ? 'WhatsApp' : 'website');
  const reply = definition.type === 'OPEN_WEBSITE'
    ? `Would you like me to open ${websiteName}?`
    : definition.type === 'SEND_WHATSAPP'
      ? `Would you like me to open WhatsApp with a message for ${resolvedParameters.contact || 'this contact'}?`
      : typeof payload?.reply === 'string' && payload.reply.trim() ? payload.reply.trim() : 'I can help with that.';

  return {
    type: definition.type,
    intent: definition.type,
    label: definition.label,
    reply,
    details: resolvedParameters,
    parameters: resolvedParameters,
    language: payload?.language || 'english',
    confidence: typeof payload?.confidence === 'number' ? payload.confidence : 0,
    source: 'gemini',
    action: definition.action,
  };
}

function clarificationResult(plan, source) {
  return {
    ...plan,
    type: 'GENERAL_CHAT',
    intent: 'GENERAL_CHAT',
    label: 'Clarification needed',
    reply: 'I am not fully sure about that sensitive action. Please tell me the contact, action, or message again.',
    details: { clarification: true, originalIntent: plan.intent || plan.type, originalCommand: source },
    parameters: { clarification: true, originalIntent: plan.intent || plan.type, originalCommand: source },
  };
}

function extractJsonFromText(input) {
  if (!input || typeof input !== 'string') return null;

  const cleaned = input
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function parseWithGemini(input) {
  const apiKey = getRuntimeApiKey();
  if (!apiKey) {
    return null;
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `${SYSTEM_INSTRUCTION}\n\nUser request: ${input}\n\nReturn only valid JSON and do not include markdown.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    const responseText = typeof response?.text === 'string'
      ? response.text
      : response?.candidates?.map((candidate) => candidate?.content?.parts?.map((part) => part?.text || '').join('') || '').join('') || '';

    if (!responseText) {
      return null;
    }

    const payload = extractJsonFromText(responseText);
    return payload && typeof payload === 'object' ? payload : null;
  } catch (error) {
    console.warn('Gemini AI planning failed, falling back to the rule-based assistant.', error);
    return null;
  }
}

export async function detectIntentWithAi(input) {
  const text = typeof input === 'string' ? input.trim() : '';

  if (!text) {
    return detectIntent(text);
  }

  const localPlan = detectIntent(text);
  if (localPlan.type === 'SET_REMINDER' || localPlan.type === 'WEATHER' || localPlan.details.localOnly || localPlan.details.pending) {
    return localPlan;
  }

  if (localPlan.confidence >= SAFE_CONFIDENCE_THRESHOLD && localPlan.type !== 'GENERAL_CHAT') {
    return localPlan;
  }

  const aiPayload = await parseWithGemini(text);
  if (aiPayload) {
    const aiPlan = toActionResult(aiPayload, text);
    return SENSITIVE_INTENTS.has(aiPlan.type) && aiPlan.confidence < SAFE_CONFIDENCE_THRESHOLD
      ? clarificationResult(aiPlan, text)
      : aiPlan;
  }

  return SENSITIVE_INTENTS.has(localPlan.type) && localPlan.confidence < SAFE_CONFIDENCE_THRESHOLD
    ? clarificationResult(localPlan, text)
    : localPlan;
}
