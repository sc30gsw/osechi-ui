export type CountdownSettings = {
  target: number | undefined;
  from: number;
  interval: number;
  autoStart: boolean;
};

type Run = { end: number; origin: number; due: number };

export type Countdown = { count: number; completed: boolean; run: Run | undefined };

export type CountdownStep = (
  countdown: Countdown,
  now: number,
  settings: CountdownSettings,
) => Countdown;

function remainingUntil(end: number, now: number): number {
  return Number.isNaN(end) ? 0 : Math.max(0, end - now);
}

function roundedUp(remaining: number, interval: number): number {
  return Math.ceil(remaining / interval) * interval;
}

function onItsGrid(end: number, origin: number, now: number, interval: number): Run {
  const toNextLine = ((origin - now - 1) % interval) + 1;
  return {
    end,
    origin,
    due: Math.min(end, now + (toNextLine > 0 ? toNextLine : toNextLine + interval)),
  };
}

function idleAt(count: number, countdown: Countdown): Countdown {
  return { count, completed: countdown.completed, run: undefined };
}

function finished(countdown: Countdown, end: number): Countdown {
  return { count: 0, completed: countdown.completed || !Number.isNaN(end), run: undefined };
}

function startOf(settings: CountdownSettings): number {
  return Number.isNaN(settings.from) ? 0 : settings.from;
}

export function idleCountdown(settings: CountdownSettings): Countdown {
  return {
    count: settings.target === undefined ? startOf(settings) : 0,
    completed: false,
    run: undefined,
  };
}

function startedToward(target: number, now: number, interval: number): Countdown {
  return {
    count: roundedUp(remainingUntil(target, now), interval),
    completed: false,
    run: onItsGrid(target, target, now, interval),
  };
}

function startedFor(count: number, now: number, interval: number): Countdown {
  return { count, completed: false, run: onItsGrid(now + count, now, now, interval) };
}

export const started: CountdownStep = (countdown, now, settings) => {
  if (countdown.run !== undefined) return countdown;
  if (settings.target !== undefined) {
    return remainingUntil(settings.target, now) === 0
      ? finished(countdown, settings.target)
      : startedToward(settings.target, now, settings.interval);
  }
  if (countdown.count > 0) return startedFor(countdown.count, now, settings.interval);
  return settings.from > 0
    ? startedFor(settings.from, now, settings.interval)
    : finished(countdown, now + settings.from);
};

export const stopped: CountdownStep = (countdown, now) =>
  countdown.run === undefined
    ? countdown
    : idleAt(remainingUntil(countdown.run.end, now), countdown);

export const restored: CountdownStep = (countdown, now, settings) =>
  idleAt(
    settings.target === undefined ? startOf(settings) : remainingUntil(settings.target, now),
    countdown,
  );

export const begun: CountdownStep = (countdown, now, settings) =>
  (settings.autoStart ? started : restored)(countdown, now, settings);

const retargeted: CountdownStep = (countdown, now, settings) => {
  if (settings.target === undefined) return restored(countdown, now, settings);
  return countdown.run !== undefined ||
    settings.autoStart ||
    remainingUntil(settings.target, now) === 0
    ? started(idleAt(countdown.count, countdown), now, settings)
    : restored(countdown, now, settings);
};

export function changedFrom(before: CountdownSettings): CountdownStep {
  return (countdown, now, settings) => {
    if (!Object.is(settings.target, before.target)) return retargeted(countdown, now, settings);
    if (countdown.run === undefined) {
      return settings.target === undefined && !Object.is(settings.from, before.from)
        ? restored(countdown, now, settings)
        : countdown;
    }
    if (settings.interval === before.interval) return countdown;
    return {
      count: countdown.count,
      completed: countdown.completed,
      run: onItsGrid(countdown.run.end, countdown.run.origin, now, settings.interval),
    };
  };
}

function countAt(run: Run, now: number, interval: number): number {
  if (now >= run.end) return 0;
  const nearestLine = run.origin + Math.round((now - run.origin) / interval) * interval;
  const left = run.end - nearestLine;
  return left > 0 ? left : left + interval;
}

export const ticked: CountdownStep = (countdown, now, settings) => {
  if (countdown.run === undefined) return countdown;
  const count = countAt(countdown.run, now, settings.interval);
  if (count === 0) return finished(countdown, countdown.run.end);
  return {
    count,
    completed: false,
    run: {
      end: countdown.run.end,
      origin: countdown.run.origin,
      due: Math.min(countdown.run.end, countdown.run.end - count + settings.interval),
    },
  };
};
