function timestamp(date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

// Fold at UTF-8 character boundaries, counting continuation spaces.
function fold(line) {
  const encoder = new TextEncoder();
  const lines = [''];
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      lines.push(' ');
      size = 1;
    }
    lines[lines.length - 1] += char;
    size += bytes;
  }
  return lines.join('\r\n');
}

export function calendarEvent(title, local, id, now = new Date()) {
  const start = new Date(local);
  if (!title.trim() || !(start > now)) throw new Error('Enter a title and a future time.');
  const summary = title.trim().replace(/[\r\n]+/g, ' ').replace(/[\\,;]/g, '\\$&');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smart Assistant//Calendar//EN',
    'BEGIN:VEVENT', 'UID:' + id + '@smart-assistant.local', 'DTSTAMP:' + timestamp(now),
    'DTSTART:' + timestamp(start), 'DURATION:PT15M', fold('SUMMARY:' + summary),
    'BEGIN:VALARM', 'TRIGGER:-PT5M', 'ACTION:DISPLAY', 'DESCRIPTION:Upcoming reminder',
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
