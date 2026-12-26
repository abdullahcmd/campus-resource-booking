// Pakistan has no daylight saving time, so a fixed offset is always correct.
const TIME_ZONE = 'Asia/Karachi';
const UTC_OFFSET = '+05:00';

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const formatTime = (iso) => formatter.format(new Date(iso));

/** Calendar date (YYYY-MM-DD) on campus, `days` from now. */
const campusDate = (days = 0) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(Date.now() + days * 86_400_000);

const campusDateTime = (date, time) => new Date(`${date}T${time}:00${UTC_OFFSET}`).toISOString();

module.exports = { formatTime, campusDate, campusDateTime };
