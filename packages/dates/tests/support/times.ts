import * as fc from "fast-check";

export function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export function wholeTimes(lastHour = 23) {
  return fc
    .record({
      hours: fc.nat({ max: lastHour }),
      minutes: fc.nat({ max: 59 }),
      seconds: fc.nat({ max: 59 }),
    })
    .map(({ hours, minutes, seconds }) => ({
      hours,
      minutes,
      seconds,
      text: [hours, minutes, seconds].map(twoDigits).join(":"),
      total: hours * 3600 + minutes * 60 + seconds,
    }));
}

export const malformedTimes = [
  "noon",
  ":",
  "::",
  "12:",
  ":30",
  "9:30 AM",
  "12.30",
  "-1:30",
  "Infinity:00",
  "１２:３０",
];
