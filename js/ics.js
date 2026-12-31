/**
 * Relax-Helper — RFC 5545 .ics Calendar Export
 * Generates recurring daily/weekly VEVENT entries with VALARM reminders
 * compatible with iOS Calendar, Google Calendar, Android & desktop clients.
 */

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatUtcStamp(date = new Date()) {
  return (
    date.getUTCFullYear() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z'
  );
}

function formatLocalDateTime(date, timeStr) {
  const [hh, mm] = (timeStr || '08:00').split(':').map(Number);
  return (
    date.getFullYear() +
    pad2(date.getMonth() + 1) +
    pad2(date.getDate()) +
    'T' +
    pad2(hh || 0) +
    pad2(mm || 0) +
    '00'
  );
}

function addMinutes(timeStr, minutesToAdd) {
  const [hh, mm] = (timeStr || '08:00').split(':').map(Number);
  const total = (hh || 0) * 60 + (mm || 0) + minutesToAdd;
  const normalized = ((total % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

function getNextSunday(from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const diff = (7 - d.getDay()) % 7;
  d.setDate(d.getDate() + diff);
  return d;
}

function escapeIcsText(str = '') {
  return String(str)
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replace(/\r?\n/g, '\\n');
}

function buildEvent({ uid, summary, description, startDate, startTime, durationMin, rrule, alarmMinutesBefore, dtStamp }) {
  const endTime = addMinutes(startTime, durationMin);
  const startDateEnd = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const [sh, sm] = startTime.split(':').map(Number);
  if (sh * 60 + sm + durationMin >= 1440) {
    startDateEnd.setDate(startDateEnd.getDate() + 1);
  }

  const trigger =
    alarmMinutesBefore > 0 ? `-PT${alarmMinutesBefore}M` : 'PT0M';

  return [
    'BEGIN:VEVENT',
    `UID:${uid}@relax-helper.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatLocalDateTime(startDate, startTime)}`,
    `DTEND:${formatLocalDateTime(startDateEnd, endTime)}`,
    `RRULE:${rrule}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    `TRIGGER:${trigger}`,
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n');
}

export function generateIcsContent(schedule) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dtStamp = formatUtcStamp(now);
  const alarmMinutes = Math.max(0, Math.min(60, Number(schedule.alarmMinutesBefore) || 0));

  const events = [
    buildEvent({
      uid: 'morning-routine',
      summary: 'Morgen-Routine (Relax-Helper)',
      description: 'Tageslicht, Wasser, kurze Bewegung und ein ruhiger Start ohne News.',
      startDate: today,
      startTime: schedule.morningTime || '07:30',
      durationMin: 15,
      rrule: 'FREQ=DAILY',
      alarmMinutesBefore: alarmMinutes,
      dtStamp,
    }),
    buildEvent({
      uid: 'evening-hygiene',
      summary: 'Abend-Schlafhygiene (Relax-Helper)',
      description: 'Bildschirme dimmen, Zimmer vorbereiten, Handy weglegen und sanft herunterfahren.',
      startDate: today,
      startTime: schedule.eveningRoutineTime || '21:30',
      durationMin: 20,
      rrule: 'FREQ=DAILY',
      alarmMinutesBefore: alarmMinutes,
      dtStamp,
    }),
    buildEvent({
      uid: 'evening-reflection',
      summary: 'Abend-Reflexion (Relax-Helper)',
      description: '4 kurze Fragen zum Tagesabschluss: Was war gut? Energie? Loslassen? Gut für die Nacht?',
      startDate: today,
      startTime: schedule.reflectionTime || '22:00',
      durationMin: 10,
      rrule: 'FREQ=DAILY',
      alarmMinutesBefore: alarmMinutes,
      dtStamp,
    }),
  ];

  if (schedule.pauseEnabled) {
    events.push(
      buildEvent({
        uid: 'midday-pause',
        summary: 'Kurze Atempause (Relax-Helper)',
        description: '3–5 Minuten durchatmen oder kurze Meditation zum Ausgleich.',
        startDate: today,
        startTime: schedule.pauseTime || '14:30',
        durationMin: 10,
        rrule: 'FREQ=DAILY',
        alarmMinutesBefore: alarmMinutes,
        dtStamp,
      })
    );
  }

  if (schedule.sundayEnabled) {
    events.push(
      buildEvent({
        uid: 'sunday-impulse',
        summary: 'Sonntags-Impuls (Relax-Helper)',
        description: 'Ruhig auf die Woche zurückblicken und bei Bedarf separat an Google-Notizen / Whiteboard anknüpfen.',
        startDate: getNextSunday(today),
        startTime: schedule.sundayTime || '18:00',
        durationMin: 15,
        rrule: 'FREQ=WEEKLY;BYDAY=SU',
        alarmMinutesBefore: alarmMinutes,
        dtStamp,
      })
    );
  }

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Relax-Helper//Offline PWA//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Relax-Helper Routinen',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcsFile(schedule) {
  const ics = generateIcsContent(schedule);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'relax-helper-routinen.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
