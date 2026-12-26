/**
 * All times are shown and entered in campus time, whatever the time zone of the
 * server or browser. Pakistan has no daylight saving, so the offset is fixed.
 */
const TIME_ZONE = 'Asia/Karachi';
const UTC_OFFSET = '+05:00';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const isoDateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatTimeRange = (start: string, end: string) =>
  `${timeFormat.format(new Date(start))} to ${timeFormat.format(new Date(end))}`;
export const toIso = (date: string, time: string) => new Date(`${date}T${time}:00${UTC_OFFSET}`).toISOString();
/** Today on campus as YYYY-MM-DD, the format date inputs use. */
export const campusToday = () => isoDateFormat.format(new Date());
