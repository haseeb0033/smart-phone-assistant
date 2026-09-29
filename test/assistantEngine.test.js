import test from 'node:test';
import assert from 'node:assert/strict';
import { isCancellation, isConfirmation, parseCommand, resolveConversationInput } from '../src/assistantEngine.js';
import { createConversationContext, updateConversationContext } from '../src/conversationContext.js';
import { normalizeRomanUrdu } from '../src/romanUrduNormalizer.js';

const expectType = (command, type) => assert.equal(parseCommand(command).type, type, command);

test('understands English, Roman Urdu, and call variations', () => {
  for (const command of ['Call Ali', 'Ali ko call karo', 'Ali ko call krdo', 'Ali ko phone laga do', 'mujhe Ali ko call karni hai', 'Please Ali ko call krdo']) {
    expectType(command, 'CALL_CONTACT');
    assert.equal(parseCommand(command).details.contact, 'Ali');
  }
});

test('extracts original message content and detects WhatsApp', () => {
  const sms = parseCommand('Ali ko msg krdo k mein aj late aaunga');
  assert.equal(sms.type, 'SEND_MESSAGE');
  assert.equal(sms.details.message, 'mein aj late aaunga');

  const mixed = parseCommand('Ali ko WhatsApp pe message kro k mein ghar aa raha hu');
  assert.equal(mixed.type, 'SEND_WHATSAPP');
  assert.equal(mixed.details.message, 'mein ghar aa raha hu');

  const english = parseCommand('Tell Ali that I will be late');
  assert.equal(english.type, 'SEND_MESSAGE');
  assert.equal(english.details.message, 'I will be late');

  const urduScript = parseCommand('علی کو میسج کرو کہ میں دیر سے آؤں گا');
  assert.equal(urduScript.type, 'SEND_MESSAGE');
  assert.equal(urduScript.details.message, 'میں دیر سے آؤں گا');
});

test('understands reminders, weather, explanations, and websites with typos', () => {
  expectType('kal subah 8 baje mujhe yaad dila dena', 'SET_REMINDER');
  expectType('8 baje reminder laga do ke class hai', 'SET_REMINDER');
  expectType('aaj mausam kaisa hai', 'WEATHER');
  expectType("What's the weather yahan?", 'WEATHER');
  expectType('mujhe AI simple Urdu mein samjhao', 'EXPLAIN');
  expectType('Ooen YouTube', 'OPEN_WEBSITE');
  expectType('youtube kholo', 'OPEN_WEBSITE');
  expectType('WhatsApp kholo', 'OPEN_WEBSITE');
  expectType('TikTok kholo', 'OPEN_WEBSITE');
});

test('normalizes without changing original user text', () => {
  const normalized = normalizeRomanUrdu('Ali ko msg krdo k mein aj late aaunga');
  assert.equal(normalized.original, 'Ali ko msg krdo k mein aj late aaunga');
  assert.match(normalized.normalized, /Ali ko message kardo ke main aaj late aaunga/);
});

test('resolves missing message and confirmation context', () => {
  const first = parseCommand('Ali ko message karo');
  assert.equal(first.type, 'SEND_MESSAGE');
  assert.deepEqual(first.details.pending, { intent: 'SEND_MESSAGE', contact: 'Ali' });

  const followUp = resolveConversationInput('mein 10 minute late aaunga', first.details.pending);
  assert.equal(followUp.type, 'SEND_MESSAGE');
  assert.equal(followUp.details.message, 'mein 10 minute late aaunga');
  assert.deepEqual(resolveConversationInput('haan', followUp), { kind: 'confirm' });
  assert.deepEqual(resolveConversationInput('theek hai', followUp), { kind: 'confirm' });
  assert.equal(isConfirmation('jee'), true);
  assert.equal(isCancellation('rehne do'), true);
  assert.equal(isCancellation('mat karo'), true);
});

test('does not turn unknown commands into actions', () => {
  const unknown = parseCommand('mujhe ek kahani suna do');
  assert.equal(unknown.type, 'GENERAL_CHAT');
  assert.equal(parseCommand('haan').type, 'GENERAL_CHAT');
  assert.equal(parseCommand('nahi').type, 'GENERAL_CHAT');
});

test('evaluates diverse natural Roman Urdu and mixed-language commands', () => {
  const cases = [
    ['CALL', 'ali ko phone laga do', 'CALL_CONTACT'],
    ['CALL', 'bhai ali ko call kar dena', 'CALL_CONTACT'],
    ['CALL', 'mujhe ali se baat karni hai', 'CALL_CONTACT'],
    ['CALL', 'ali ko phone milao', 'CALL_CONTACT'],
    ['CALL', 'can you call ali', 'CALL_CONTACT'],
    ['CALL', 'Please Ali ko call kar do', 'CALL_CONTACT'],
    ['MESSAGE', 'ali ko keh do main ghar aa raha hu', 'SEND_MESSAGE'],
    ['MESSAGE', 'ali ko bata do k main late ho jaunga', 'SEND_MESSAGE'],
    ['MESSAGE', 'ali ko ek msg karna hai', 'SEND_MESSAGE'],
    ['MESSAGE', 'ali ko text bhej do', 'SEND_MESSAGE'],
    ['MESSAGE', 'ali ko likh do ke main raste mein hu', 'SEND_MESSAGE'],
    ['MESSAGE', 'Ali ko message karo ke I will be late', 'SEND_MESSAGE'],
    ['WHATSAPP', 'ali ko whatsapp kar do', 'SEND_WHATSAPP'],
    ['WHATSAPP', 'whatsapp pe ali ko bata do main late hun', 'SEND_WHATSAPP'],
    ['WHATSAPP', 'ali ko watsapp msg krna hai', 'SEND_WHATSAPP'],
    ['WHATSAPP', 'ali ko whatsapp par likh do k main ghar pohanch gaya', 'SEND_WHATSAPP'],
    ['WHATSAPP', 'Ali ko WhatsApp pe msg karo that I am coming', 'SEND_WHATSAPP'],
    ['REMINDER', 'kal mujhe 8 baje yaad dila dena', 'SET_REMINDER'],
    ['REMINDER', '8 baje yaad karwa dena', 'SET_REMINDER'],
    ['REMINDER', 'meri class ka reminder laga do', 'SET_REMINDER'],
    ['REMINDER', 'kal subah class yaad dila dena', 'SET_REMINDER'],
    ['REMINDER', 'Kal morning 8 baje reminder laga dena', 'SET_REMINDER'],
    ['WEATHER', 'yahan mausam kaisa hai', 'WEATHER'],
    ['WEATHER', 'aj kitni garmi hai', 'WEATHER'],
    ['WEATHER', 'bahar temperature kitna hai', 'WEATHER'],
    ['WEATHER', 'mausam batao', 'WEATHER'],
    ['WEATHER', 'aj ka weather kya hai', 'WEATHER'],
    ['MIXED', "What's the weather yahan?", 'WEATHER'],
    ['MIXED', 'Ali ko call krdo please', 'CALL_CONTACT'],
    ['MIXED', 'Please Ali ko call kar do', 'CALL_CONTACT'],
    ['MIXED', 'Ali ko message karo ke I will be late.', 'SEND_MESSAGE'],
    ['MIXED', 'Ali ko WhatsApp pe msg karo that I am coming.', 'SEND_WHATSAPP'],
    ['GENERAL CHAT', 'salam, tum kaise ho', 'GENERAL_CHAT'],
    ['GENERAL CHAT', 'mujhe AI simple Urdu mein samjhao', 'EXPLAIN'],
    ['UNKNOWN', 'mujhe ek kahani suna do', 'GENERAL_CHAT'],
    ['UNKNOWN', 'call kar do', 'GENERAL_CHAT'],
    ['UNKNOWN', 'send something somewhere', 'GENERAL_CHAT'],
  ];
  const failures = [];

  for (const [group, input, expected] of cases) {
    const parsed = parseCommand(input);
    if (parsed.type !== expected) failures.push({ group, input, expected, detected: parsed.type });
    assert.equal(parsed.intent, parsed.type);
    assert.equal(parsed.source, 'local');
    assert.equal(typeof parsed.language, 'string');
    assert.equal(typeof parsed.confidence, 'number');
  }

  console.log(`Total: ${cases.length}`);
  console.log(`Passed: ${cases.length - failures.length}`);
  console.log(`Failed: ${failures.length}`);
  for (const failure of failures) {
    console.log(`[${failure.group}] Input: ${failure.input} | Expected intent: ${failure.expected} | Detected intent: ${failure.detected}`);
  }
  assert.equal(failures.length, 0);
});

test('preserves contact context through confirmations and message follow-ups', () => {
  const callPlan = parseCommand('Ali ko call karo');
  const callContext = updateConversationContext(createConversationContext(), callPlan);
  assert.equal(callContext.lastContact, 'Ali');
  assert.deepEqual(resolveConversationInput('haan', callContext), { kind: 'confirm' });
  assert.deepEqual(resolveConversationInput('nahi', callContext), { kind: 'cancel' });

  const messagePlan = parseCommand('Ali ko WhatsApp pe message karo');
  const messageContext = updateConversationContext(createConversationContext(), messagePlan);
  const messageFollowUp = resolveConversationInput('main abhi so raha hoon', messageContext);
  assert.equal(messageFollowUp.type, 'SEND_WHATSAPP');
  assert.equal(messageFollowUp.details.contact, 'Ali');
  assert.equal(messageFollowUp.details.message, 'main abhi so raha hoon');

  const regularCall = parseCommand('Ali ko Whatsapp par call milao');
  assert.equal(regularCall.details.contextIntent, 'WHATSAPP_CALL');
  const whatsappCallContext = updateConversationContext(createConversationContext(), regularCall);
  const regularFollowUp = resolveConversationInput('regular call', whatsappCallContext);
  assert.equal(regularFollowUp.type, 'CALL_CONTACT');
  assert.equal(regularFollowUp.details.contact, 'Ali');

  const callThenMessage = resolveConversationInput('actually message karo', callContext);
  assert.equal(callThenMessage.type, 'SEND_MESSAGE');
  assert.deepEqual(callThenMessage.details.pending, { intent: 'SEND_MESSAGE', contact: 'Ali' });
});

test('keeps weather permission follow-up tied to the original request', () => {
  const weatherPlan = parseCommand('Aaj mausam kesa hy');
  const weatherContext = updateConversationContext(createConversationContext(), {
    ...weatherPlan,
    details: { ...weatherPlan.details, weatherError: true, originalCommand: 'Aaj mausam kesa hy' },
  });
  const retry = resolveConversationInput('Allowed', weatherContext);
  assert.equal(retry.kind, 'weather-retry');
  assert.equal(retry.request.originalCommand, 'Aaj mausam kesa hy');
  assert.equal(resolveConversationInput('Allowed', createConversationContext()), null);
});
