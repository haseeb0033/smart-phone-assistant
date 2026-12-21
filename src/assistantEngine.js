import { resolveContact } from './contacts.js';
import { normalizeRomanUrdu } from './romanUrduNormalizer.js';
import { getSafeWebsiteByName } from './safeWebsites.js';

const CONTACTS = ['Ali', 'Ahmed', 'Ammi'];

function titleCase(value) {
  return value ? value.trim().replace(/\b\w/g, (letter) => letter.toUpperCase()) : '';
}

function clean(value) {
  return value?.replace(/[.!?,،]+$/u, '').trim();
}

function cleanContact(value) {
  return titleCase(clean(value)?.replace(/^(?:please|mujhe|aap|to|bhai)\s+/i, '').replace(/\s+(?:bhai|ai)$/i, ''));
}

function result(type, label, reply, details = {}, extra = {}) {
  return {
    type,
    intent: type,
    label,
    reply,
    details,
    parameters: details,
    language: extra.language || details.language || 'english',
    confidence: extra.confidence ?? details.confidence ?? 0.2,
    source: extra.source || 'local',
    ...extra,
  };
}

function withContactNumber(details) {
  const contact = resolveContact(details.contact);
  return contact ? { ...details, contact: contact.name, phoneNumber: contact.phoneNumber } : details;
}

function websiteDetails(name) {
  const website = getSafeWebsiteByName(name);
  return website ? { app: website.name, url: website.url } : { app: titleCase(name) };
}

function general(reply = 'I am not sure what you want me to do. Try saying it another way. For example: “Call Ali”, “Search AI courses”, or “Aaj mausam kaisa hai.”', details = {}) {
  return result('GENERAL_CHAT', 'General question', reply, details);
}

function languageOf(text) {
  if (/[\u0600-\u06ff]/u.test(text)) return 'urdu';
  if (/\b(?:mujhe|karo|karna|mausam|aaj|yahan|bhejo|yaad|kholo)\b/i.test(text)) return 'roman_urdu';
  if (/\b(?:ko|ke|par|pe|mein|main|krdo|msg|hun|hu)\b/i.test(text)) return 'mixed';
  return 'english';
}

function metadata(text, confidence = 0.9) {
  return { language: languageOf(text), confidence };
}

function confidenceFor({ contact = '', message = '', action = false, time = false, ambiguous = false }) {
  if (ambiguous) return 0.35;
  let confidence = action ? 0.72 : 0.25;
  if (contact) confidence += 0.12;
  if (message) confidence += 0.08;
  if (time) confidence += 0.06;
  return Math.min(confidence, 0.98);
}

function extractCall(text) {
  const match = text.match(/(?:^|\b)(?:please\s+)?(?:mujhe\s+)?(.+?)\s+(?:ko|کو)\s+(?:(?:whats?app|watsapp|whatsap|whatsapp)\s+(?:par|pe|pr)\s+)?(?:call|cal|phone|فون|کال)(?:\s+(?:karo|kro|krdo|kar do|karna(?:\s+hai)?|laga(?:\s+do)?|lagao|milao))?/iu)
    || text.match(/(?:call|cal|phone|فون|کال)\s+(?:karo|kar do|krdo)?\s*(.+?)(?:\s+please)?$/iu)
    || text.match(/(?:mujhe\s+)?(.+?)\s+(?:ko|se)\s+(?:baat\s+karni|baat)\s+.*$/iu);
  const candidate = match?.[1] ? cleanContact(match[1]) : '';
  return /^(?:karo|kro|krdo|kar do|karna|laga do|lagao|milao)$/iu.test(candidate) ? '' : candidate;
}

function extractWhatsAppCallContact(text) {
  const match = text.match(/(?:^|\b)(?:please\s+)?(?:mujhe\s+)?(.+?)\s+(?:ko|کو)\s+(?:whats?app|watsapp|whatsap|whatsapp)\s+(?:par|pe|pr)?\s*(?:call|phone|کال|فون)/iu);
  return match?.[1] ? cleanContact(match[1]) : '';
}

function extractMessage(text) {
  const alias = '(?:message|msg|messege|text|sms|پیغام|میسج)';
  const verb = '(?:bhej do|bhejo|bhej|karna hai|kar do|kardo|krdo|karo|kro|kr|send karo|keh do|kehna|bata do|batado|likh do|likh dena|whatsapp kar do|whatsapp karo|بھیجو|کرو|کہہ دو|بتا دو|لکھ دو)';
  const patterns = [
    new RegExp(`^(?:(?:whats?app|watsapp|whatsap|whatsapp)(?:\\s+(?:par|pe|pr))?\\s+)?(.+?)\\s+(?:ko|کو)\\s+(?:${alias}\\s+)?${verb}(?:\\s+(?:ke|k|that|کہ)\\s*|\\s*[:,-]\\s*|\\s+)?(.*)$`, 'iu'),
    new RegExp(`^(?:please\\s+)?(.+?)\\s+(?:ko|کو)\\s+(?:(?:whats?app|watsapp|whatsap|whatsapp)(?:\\s+(?:par|pe|pr))?\\s+)?(?:ek\\s+)?(?:${alias}\\s+)?${verb}(?:\\s+(?:ke|k|that|کہ)\\s*|\\s*[:,-]\\s*|\\s+)?(.*)$`, 'iu'),
    /^(?:tell|text|message|send)\s+(.+?)\s+(?:that|saying|ke|k|to)\s+(.+)$/iu,
    /^(?:tell|text|message)\s+(.+?)\s+(.+)$/iu,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return { contact: cleanContact(match[1]), message: match[2]?.trim() || '' };
  }
  return null;
}

function extractWeatherLocation(text) {
  const match = text.match(/\b(?:weather|temperature|mausam|mousam|mosam|موسم|درجہ حرارت)\s+(?:in|for|of|mein|ka|ki|here|yahan)\s+(.+?)(?:[?!.،]+)?$/iu);
  return match?.[1] ? clean(match[1]) : 'here';
}

function extractReminder(text) {
  const timeMatch = text.match(/\b(?:tomorrow|today|tonight|kal|aaj|کل|آج)(?:\s+(?:morning|subah|evening|shaam|night|raat|صبح|شام))?(?:\s+(?:at|ko|pe|پر))?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/iu);
  const standaloneTime = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje|بجے)\b/iu);
  const day = /\b(kal|tomorrow|کل)\b/iu.test(text) ? 'tomorrow' : /\b(today|aaj|آج)\b/iu.test(text) ? 'today' : '';
  const time = timeMatch || standaloneTime;
  const hasReminderAction = /(?:remind|reminder|yaad|laga do|karwa|dila dena|یاد|ریماینڈر)/iu.test(text);
  if (!time && !hasReminderAction) return null;
  const meridiem = time?.[3]?.toUpperCase() || (/subah|morning|صبح/iu.test(text) ? 'AM' : /shaam|evening|raat|night|شام/iu.test(text) ? 'PM' : '');
  const timeLabel = time ? `${time[1]}${time[2] ? `:${time[2]}` : ''}${meridiem ? ` ${meridiem}` : ''}` : (/subah|morning|صبح/iu.test(text) ? 'morning' : '');
  const reminderMatch = text.match(/(?:ke|k|that|saying|کہ)\s+(.+)$/iu);
  const reminder = reminderMatch?.[1]?.trim() || clean(text.replace(/.*?(?:reminder|yaad(?: dila| karwa)?(?: dena)?|laga do)\s*/iu, '')) || 'Your reminder';
  return { time: [day, timeLabel].filter(Boolean).join(' '), reminder };
}

function parseOpenWebsite(text, normalized) {
  if (!/(?:^|\s)(?:open|ooen|opeen|launch|start|kholo|khol do|کھولو)(?:\s|$)/iu.test(normalized)) return null;
  const app = clean(normalized
    .replace(/^(?:please\s+)?(?:open|ooen|opeen|launch|start)\s*/iu, '')
    .replace(/\s+(?:kholo|khol do|کھولو)$/iu, '')
    .replace(/\s+(?:please|plz)$/iu, ''));
  return app ? result('OPEN_WEBSITE', 'Open website', `Would you like me to open ${getSafeWebsiteByName(app)?.name || titleCase(app)}?`, websiteDetails(app), { action: 'Open website', ...metadata(text, 0.96) }) : null;
}

export function parseCommand(input) {
  const text = typeof input === 'string' ? input.trim() : '';
  if (!text) return general('Please type or say a command, and I will prepare a safe preview.');
  const normalized = normalizeRomanUrdu(text).normalized;
  const lower = normalized.toLowerCase();

  if (/^(?:haan|han|yes|ji|jee|okay|ok|kar do|kardo|ہاں|جی)\b/iu.test(lower)) return general('Please confirm the pending action first.');
  if (/^(?:nahi|nahin|no|cancel|rehne do|نہیں)\b/iu.test(lower)) return general('There is no pending action to cancel.');

  if (/\b(?:whats?app|watsapp|whatsap)\b.*\b(?:call|phone|کال|فون)\b/iu.test(lower)) {
    const contact = extractWhatsAppCallContact(text) || extractWhatsAppCallContact(normalized);
    return contact
      ? general(`I can't start a WhatsApp call directly from the browser. I can open WhatsApp so you can call ${contact} there, or I can make a regular phone call.`, { contextIntent: 'WHATSAPP_CALL', contact, target: contact, whatsappCall: true })
      : general("Who should I call on WhatsApp? I can open WhatsApp for you or make a regular phone call.", { contextIntent: 'WHATSAPP_CALL', whatsappCall: true });
  }

  if (/\b(?:call|phone|ring|cal|فون|کال)\b|\b(?:phone|call)\s+(?:karna|laga|lagao)|\b(?:phone|call)\s+(?:karo|kardo|kar do)|\bbaat\s+karni\b/iu.test(lower)) {
    const contact = extractCall(text) || extractCall(normalized);
    const confidence = confidenceFor({ contact, action: true, ambiguous: !contact });
    return contact
      ? result('CALL_CONTACT', 'Call contact', `I understood that you want to call ${contact}.`, withContactNumber({ contact }), { action: 'Phone call', ...metadata(text, confidence) })
      : general('Who would you like me to call? Try “call Ali”.');
  }

  if (/\b(?:remind|reminder|remember|yaad|یاد|reminder laga|یاد دلانا)\b/iu.test(lower)) {
    const reminder = extractReminder(normalized);
    const task = text.match(/^remind me\b.*?\bto\s+(.+)$/iu);
    if (task && reminder) reminder.reminder = task[1];
    return reminder
      ? result('SET_REMINDER', 'Set reminder', reminder.time ? `I understood that you want a reminder for ${reminder.time}.` : 'What time should I set this reminder for?', { ...reminder }, { action: 'Set reminder', ...metadata(text, confidenceFor({ action: true, time: Boolean(reminder.time) })) })
      : general('What time should I remind you? Try “remind me tomorrow at 8 AM”.');
  }

  if (/\b(?:weather|temperature|mausam|mousam|mosam|temprature|موسم|درجہ حرارت|garmi|sardi)\b|what'?s\s+the\s+(?:temperature|weather)/iu.test(lower)) {
    return result('WEATHER', 'Check weather', 'I will check the current weather for you.', { location: extractWeatherLocation(normalized), ...metadata(text) }, { action: 'Get weather' });
  }

  if (/\b(?:explain|samjhao|samjha|matlab|سمجھ|سمجھاؤ)\b/iu.test(lower)) {
    const source = clean(text.replace(/^(?:explain|isko|mujhe)\s*/iu, '').replace(/\s+(?:in|mein)\s+urdu\s*(?:samjhao|samjha)?$/iu, '').replace(/\s+(?:samjhao|samjha)$/iu, '')) || 'Your message';
    if (/^(?:this|your message)$/iu.test(source)) return general('Please paste the English message you want me to explain in Urdu.');
    if (/\bAI\b|artificial intelligence/iu.test(source)) return result('EXPLAIN', 'Explain in Urdu', 'AI yani Artificial Intelligence computer systems ko seekhne, samajhne aur faislay karne mein madad deti hai.', { source, ...metadata(text) }, { action: 'Explain in Urdu' });
    return result('EXPLAIN', 'Explain in Urdu', 'I can explain this message in simple Urdu.', { source, ...metadata(text) }, { action: 'Explain in Urdu' });
  }

  if (/\b(?:translate|tarjuma|urdu mein|اردو)\b/iu.test(lower)) {
    const source = clean(text.replace(/^(?:translate|tarjuma)\s*/iu, '').replace(/^(?:this|this message)\s+(?:into|to)\s+urdu$/iu, '')) || 'Your message';
    return result('TRANSLATE', 'Translate to Urdu', 'I can prepare this message for translation into Urdu.', { source, ...metadata(text) }, { action: 'Translate to Urdu' });
  }

  const website = parseOpenWebsite(text, normalized);
  if (website) return website;

  if (/\b(?:send|text|message|msg|messege|sms|whats?app|watsapp|whatsap|tell|kaho|bolo|keh|kehna|bata|batado|likh|likh do)\b|پیغام|میسج|\b(?:message|msg|text)\s+(?:bhejo|karo|kardo)/iu.test(lower)) {
    const message = extractMessage(text) || extractMessage(normalized);
    const isWhatsApp = /\b(?:whats?app|watsapp|whatsap)\b/iu.test(text);
    if (message?.contact && !message.message) {
      const type = isWhatsApp ? 'SEND_WHATSAPP' : 'SEND_MESSAGE';
      return result(type, isWhatsApp ? 'Send WhatsApp message' : 'Send SMS', `What should I send to ${message.contact}? Please include the message text.`, { contact: message.contact, pending: { intent: type, contact: message.contact }, requiresInput: 'message' }, { action: isWhatsApp ? 'WhatsApp composer' : 'SMS composer', ...metadata(text, 0.82) });
    }
    if (message?.contact) {
      const type = isWhatsApp ? 'SEND_WHATSAPP' : 'SEND_MESSAGE';
      const confidence = confidenceFor({ contact: message.contact, message: message.message, action: true });
      return result(type, isWhatsApp ? 'Send WhatsApp message' : 'Send SMS', isWhatsApp ? `Would you like me to open WhatsApp with a message for ${message.contact}?` : `I understood that you want to send a message to ${message.contact}.`, withContactNumber(message), { action: isWhatsApp ? 'WhatsApp composer' : 'SMS composer', ...metadata(text, confidence) });
    }
    return general('Please include a contact and message, for example: “Tell Ali that I will be late”.');
  }

  if (/\b(?:search|searcy|serach|find|look up|dhoondo)\b/iu.test(lower)) {
    const query = clean(text.replace(/^(?:search for|search|searcy|serach|find|look up|dhoondo)\s*/iu, ''));
    return query ? result('SEARCH', 'Search the web', `I can search for “${query}”.`, { query, ...metadata(text) }, { action: 'Search' }) : general('What should I search for?');
  }

  if (/^(?:hi|hello|hey|salam|assalamu alaikum|asalam o alaikum)\b/iu.test(lower)) return general('Wa Alaikum Assalam. How can I help you today?');
  if (/^(?:how are you|tum kese ho|tum kaise ho|aap kese hain|aap kaise hain)\s*[?!.]?\s*$/iu.test(lower)) return general('I am doing well and ready to help. You can ask me to call, message, search, check the weather, or explain something.');
  if (/\b(?:today'?s date|today date|which city am i in|what city am i in|where am i)\b/iu.test(lower)) return general(`Today is ${new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date())}. I cannot identify your city without location access.`);

  return general(/\b(?:mujhe|ko|karo|aaj|mausam|yahan|mein|main|chahiye|batao)\b/iu.test(lower)
    ? 'Mujhe samajh nahi aaya. Is tarah dobara kahen: “Ali ko call karo”, “Ali ko message kro k mein aa rha hu”, ya “Aaj mausam kaisa hai.”'
    : undefined);
}

export function isConfirmation(input) {
  return /^(?:haan|han|yes|ji|jee|okay|ok|kar do|kardo|theek hai|ٹھیک ہے|ہاں|جی)\s*[.!]?$/iu.test(String(input).trim());
}

export function isCancellation(input) {
  return /^(?:nahi|nahin|no|cancel|rehne do|mat karo|مت کرو|نہیں)\s*[.!]?$/iu.test(String(input).trim());
}

export function resolveConversationInput(input, pending) {
  if (!pending) return null;
  const isConversationContext = Object.prototype.hasOwnProperty.call(pending, 'lastIntent')
    || Object.prototype.hasOwnProperty.call(pending, 'pendingConfirmation')
    || Object.prototype.hasOwnProperty.call(pending, 'weatherRequest');
  const context = isConversationContext ? pending : { pendingAction: pending };
  const activeAction = context.pendingAction || context.pendingConfirmation;
  const contact = context.lastContact || activeAction?.details?.contact || pending.contact || null;
  const normalizedInput = String(input).trim();

  if ((context.pendingAction || context.pendingConfirmation) && isConfirmation(normalizedInput)) return { kind: 'confirm' };
  if ((context.pendingAction || context.pendingConfirmation) && isCancellation(normalizedInput)) return { kind: 'cancel' };

  if (context.weatherRequest && /^(?:allowed|allow|permission granted|location allowed)$/iu.test(normalizedInput)) {
    return { kind: 'weather-retry', request: context.weatherRequest };
  }

  if (contact && /^(?:make it a regular call|regular call|call him normally|call normally|actually call(?: him)?(?: instead)?|call him)$/iu.test(normalizedInput)) {
    return result('CALL_CONTACT', 'Call contact', `Would you like me to call ${contact}?`, withContactNumber({ contact }), { action: 'Phone call', ...metadata(normalizedInput, 0.94) });
  }

  if (contact && /^(?:send it on whatsapp instead|use whatsapp instead|whatsapp instead|whatsapp karo|actually whatsapp(?: message)?(?: karo)?|whatsapp kar do)$/iu.test(normalizedInput)) {
    if (context.lastMessage) {
      return result('SEND_WHATSAPP', 'Send WhatsApp message', `Would you like me to open WhatsApp with a message for ${contact}?`, withContactNumber({ contact, message: context.lastMessage }), { action: 'WhatsApp composer', ...metadata(normalizedInput, 0.94) });
    }
    return result('SEND_WHATSAPP', 'Send WhatsApp message', `What message should I send to ${contact}?`, { contact, pending: { intent: 'SEND_WHATSAPP', contact }, requiresInput: 'message' }, { action: 'WhatsApp composer', ...metadata(normalizedInput, 0.88) });
  }

  if (contact && /^(?:use sms instead|send it by sms|sms instead|actually message(?: karo)?|message karo|text karo|send a message)$/iu.test(normalizedInput)) {
    if (context.lastMessage) {
      return result('SEND_MESSAGE', 'Send SMS', `I understood that you want to send a message to ${contact}.`, withContactNumber({ contact, message: context.lastMessage }), { action: 'SMS composer', ...metadata(normalizedInput, 0.94) });
    }
    return result('SEND_MESSAGE', 'Send SMS', `What message should I send to ${contact}?`, { contact, pending: { intent: 'SEND_MESSAGE', contact }, requiresInput: 'message' }, { action: 'SMS composer', ...metadata(normalizedInput, 0.88) });
  }

  if (contact && /^(?:change the message|change message|new message)$/iu.test(normalizedInput)) {
    return result(activeAction?.type || 'SEND_MESSAGE', 'Message update', `What message should I send to ${contact}?`, { contact, pending: { intent: activeAction?.type || 'SEND_MESSAGE', contact }, requiresInput: 'message' }, { action: activeAction?.action || 'SMS composer', ...metadata(normalizedInput, 0.88) });
  }

  const pendingIntent = activeAction?.type || pending.intent || (pending.lastQuestion ? pending.lastIntent : null);
  if (contact && (pendingIntent === 'SEND_MESSAGE' || pendingIntent === 'SEND_WHATSAPP')) {
    const message = clean(String(input).trim().replace(/^(?:ke|k|that|saying)\s+/iu, ''));
    if (!message) return null;
    const type = pendingIntent;
    return result(type, type === 'SEND_WHATSAPP' ? 'Send WhatsApp message' : 'Send SMS', type === 'SEND_WHATSAPP' ? `Would you like me to open WhatsApp with a message for ${contact}?` : `I understood that you want to send a message to ${contact}.`, withContactNumber({ contact, message }), { action: type === 'SEND_WHATSAPP' ? 'WhatsApp composer' : 'SMS composer', ...metadata(input) });
  }
  return null;
}

export const detectIntent = parseCommand;

export function getSuggestions() {
  return ['Call Ali', 'Remind me tomorrow at 8 AM', 'Explain this in Urdu', 'Open YouTube'];
}

export function getKnownContacts() {
  return CONTACTS;
}
