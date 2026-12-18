/** Spain's peninsular clock, including daylight saving. Hours mirror the site's LocalBusiness. */
const madrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hourCycle: 'h23',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function studioTime(now: Date) {
  const values = Object.fromEntries(madrid.formatToParts(now).map((item) => [item.type, item.value]));
  const { weekday, hour, minute, second } = values;
  const h = Number(hour);
  let next: string;
  let active = false;
  if (weekday === 'Sun') next = 'El lunes a las 9:00';
  else if (weekday === 'Sat') {
    active = h >= 10 && h < 14;
    next = active ? 'Hasta las 14:00' : h < 10 ? 'Hoy a las 10:00' : 'El lunes a las 9:00';
  } else {
    active = (h >= 9 && h < 14) || (h >= 16 && h < 19);
    next =
      h < 9
        ? 'Hoy a las 9:00'
        : h < 14
          ? 'Hasta las 14:00'
          : h < 16
            ? 'Hoy a las 16:00'
            : h < 19
              ? 'Hasta las 19:00'
              : weekday === 'Fri'
                ? 'Mañana a las 10:00'
                : 'Mañana a las 9:00';
  }
  return { active, next, clock: hour + ':' + minute, second };
}
