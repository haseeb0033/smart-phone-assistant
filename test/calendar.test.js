import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarEvent } from '../src/calendar.js';

test('exports a UTC event with a five-minute reminder and safe multilingual text', () => {
  const file = calendarEvent('یاد'.repeat(30) + ',milk;\nATTENDEE:me', '2099-01-01T10:00+05:00', 'demo');
  assert.ok(file.includes('DTSTART:20990101T050000Z'));
  assert.ok(file.includes('TRIGGER:-PT5M'));
  assert.ok(file.replaceAll('\r\n ', '').includes('\\,milk\\; ATTENDEE:me'));
  assert.ok(file.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});

test('rejects empty, expired and malformed events', () => {
  for (const [name, time] of [[' ', '2099-01-01'], ['call', '2001-01-01'], ['call', 'bad']]) {
    assert.throws(() => calendarEvent(name, time, 'demo'));
  }
});

test('a reminder reaches the local editor with its original task text', async () => {
  const { detectIntentWithAi } = await import('../src/aiService.js');
  const intent = await detectIntentWithAi('Remind me tomorrow at 5 pm to buy Milk');
  assert.equal(intent.type, 'SET_REMINDER');
  assert.equal(intent.details.reminder, 'buy Milk');
  assert.equal(intent.details.time, 'tomorrow 5 PM');
});
