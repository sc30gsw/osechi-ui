import * as fc from "fast-check";
import type { TestContext } from "vite-plus/test";
import { runsFrom, runsOfThisRun } from "#/tests/support/property-runs.ts";
import { seedFrom, seedOfThisRun } from "#/tests/support/property-seed.ts";

const shareOfTheTestTimeout = 0.9;
const shareBeforeTheTestTimesOut = 0.97;
const shareForMoreRuns = 0.3;

export type PropertyParameters<Ts> = Pick<
  fc.Parameters<Ts>,
  "numRuns" | "examples" | "seed" | "path" | "endOnFailure" | "verbose"
>;

function waitBeforeARetry({ retry }: TestContext["task"]): number {
  return typeof retry === "object" ? (retry.delay ?? 0) : 0;
}

function attemptStartedAt(task: TestContext["task"]): number {
  const previous = task.result?.attempts?.at(-1);
  if (!previous) return task.result?.startTime ?? Date.now();
  const previousEndedAt = previous.startTime + previous.duration;
  return previous.repeatIndex === task.result?.repeatCount
    ? previousEndedAt + waitBeforeARetry(task)
    : previousEndedAt;
}

function limitAt(task: TestContext["task"], share: number): number | undefined {
  if (!Number.isFinite(task.timeout) || task.timeout <= 0) return undefined;
  return attemptStartedAt(task) + task.timeout * share;
}

function timeLimit({ task }: TestContext): fc.Plugin<unknown>[] {
  const runsOutAt = limitAt(task, shareOfTheTestTimeout);
  if (runsOutAt === undefined) return [];
  return [fc.interruptAfterTimeLimit(runsOutAt - Date.now(), { failOnInterrupt: true })];
}

function drawsUntilTheShareForMoreRuns({ task }: TestContext): fc.Plugin<unknown>[] {
  const endsAt = limitAt(task, shareForMoreRuns);
  if (endsAt === undefined) return [];
  return [
    () => {
      let drawnTooLate = Date.now() >= endsAt;
      return {
        decorateGenerate: (nestedGenerate) => (mrng, runId) => {
          drawnTooLate = Date.now() >= endsAt;
          return nestedGenerate(mrng, runId);
        },
        decorateRun: (nestedRun) => (value, executionContext) =>
          drawnTooLate ? new fc.PreconditionFailure(true) : nestedRun(value, executionContext),
      };
    },
  ];
}

type Attempt = { key: string; going: Set<PromiseLike<unknown>> };

const attempts = new WeakMap<TestContext["task"], Attempt>();

function attemptKey({ result }: TestContext["task"]): string {
  return `${result?.repeatCount ?? 0}:${result?.attempts?.length ?? 0}`;
}

function runsOfThisAttempt(task: TestContext["task"]): Set<PromiseLike<unknown>> | undefined {
  const attempt = attempts.get(task);
  return attempt?.key === attemptKey(task) ? attempt.going : undefined;
}

export function propertyRunsGoing(task: TestContext["task"]): number {
  return runsOfThisAttempt(task)?.size ?? 0;
}

function isPending(outcome: unknown): outcome is PromiseLike<unknown> {
  return typeof outcome === "object" && outcome !== null && "then" in outcome;
}

function trackRunsIn(going: Set<PromiseLike<unknown>>): fc.Plugin<unknown> {
  return () => ({
    decorateRun: (nestedRun) => (value, executionContext) => {
      const outcome = nestedRun(value, executionContext);
      if (isPending(outcome)) {
        going.add(outcome);
        const ended = () => going.delete(outcome);
        outcome.then(ended, ended);
      }
      return outcome;
    },
  });
}

function tracksEachRun({ task }: TestContext): fc.Plugin<unknown> {
  const going = runsOfThisAttempt(task) ?? new Set<PromiseLike<unknown>>();
  attempts.set(task, { key: attemptKey(task), going });
  return trackRunsIn(going);
}

function timeLeftUntil(endsAt: number): { elapsed: Promise<void>; cancel: () => void } {
  const elapsed = Promise.withResolvers<void>();
  const pending = setTimeout(elapsed.resolve, Math.max(0, endsAt - Date.now()));
  return { elapsed: elapsed.promise, cancel: () => clearTimeout(pending) };
}

async function runsEnded({ task }: TestContext): Promise<number> {
  const going = runsOfThisAttempt(task);
  if (going === undefined) return 0;
  const waitedFor = limitAt(task, shareBeforeTheTestTimesOut);
  if (waitedFor === undefined) {
    await Promise.allSettled(going);
    return going.size;
  }
  const timeLeft = timeLeftUntil(waitedFor);
  await Promise.race([Promise.allSettled(going), timeLeft.elapsed]);
  timeLeft.cancel();
  return going.size;
}

type Replay = { seed: number; path: string };

const replayPathInCounterexample = /\/\*replayPath="([^"]*)"\*\//g;

function replayPathsOf(message: string): string[] {
  return [...message.matchAll(replayPathInCounterexample)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  );
}

function replayHint(replay: Replay, message: string): string {
  const replayPaths = replayPathsOf(message);
  const commands =
    replayPaths.length === 0
      ? ""
      : ` and ${replayPaths.map((path) => `\`replayPath: "${path}"\``).join(" and ")} in the constraints of the matching \`fc.commands\``;
  return `To replay this failure, set \`seed: ${replay.seed}\` and \`path: "${replay.path}"\` in the parameters of this property${commands}, run again, and remove them afterwards.`;
}

function replayRecorder(): { plugin: fc.Plugin<unknown>; replay: () => Replay | undefined } {
  let found: Replay | undefined;
  return {
    plugin: () => ({
      onAllRunsComplete: ({ seed, counterexamplePath }) => {
        found = counterexamplePath === null ? undefined : { seed, path: counterexamplePath };
      },
    }),
    replay: () => found,
  };
}

function reported(failure: unknown, going: number, replay: Replay | undefined): unknown {
  if (going === 0 && replay === undefined) return failure;
  const message = failure instanceof Error ? failure.message : String(failure);
  const runs = going === 1 ? "1 run of the property was" : `${going} runs of the property were`;
  const lines = [
    message,
    ...(replay === undefined ? [] : [replayHint(replay, message)]),
    ...(going === 0
      ? []
      : [`${runs} still going when the test's time ran out, and may still act on the page.`]),
  ];
  return new Error(lines.join("\n"), { cause: failure });
}

type TimedPropertyParameters<Ts> = PropertyParameters<Ts> & {
  startedAt: number;
  timeout: number;
};

function parametersOf<Ts>(
  { numRuns, examples, seed, path, endOnFailure, verbose }: PropertyParameters<Ts>,
  plugins: fc.Parameters<Ts>["plugins"],
): fc.Parameters<Ts> {
  const fixedSeed = seed ?? seedFrom(seedOfThisRun());
  return {
    ...(numRuns === undefined ? {} : { numRuns }),
    ...(examples === undefined ? {} : { examples }),
    ...(fixedSeed === undefined ? {} : { seed: fixedSeed }),
    ...(path === undefined ? {} : { path }),
    ...(endOnFailure === undefined ? {} : { endOnFailure }),
    ...(verbose === undefined ? {} : { verbose }),
    plugins,
  };
}

export async function assertPropertyWithin<Ts>(
  property: fc.Property<Ts>,
  {
    startedAt,
    timeout,
    numRuns,
    examples,
    seed,
    path,
    endOnFailure,
    verbose,
  }: TimedPropertyParameters<Ts>,
): Promise<void> {
  const going = new Set<PromiseLike<unknown>>();
  const recorder = replayRecorder();
  try {
    await fc.assert(
      property,
      parametersOf({ numRuns, examples, seed, path, endOnFailure, verbose }, [
        fc.interruptAfterTimeLimit(startedAt + timeout * shareOfTheTestTimeout - Date.now(), {
          failOnInterrupt: true,
        }),
        trackRunsIn(going),
        recorder.plugin,
      ]),
    );
  } catch (failure) {
    const timeLeft = timeLeftUntil(startedAt + timeout * shareBeforeTheTestTimesOut);
    await Promise.race([Promise.allSettled(going), timeLeft.elapsed]);
    timeLeft.cancel();
    throw reported(failure, going.size, recorder.replay());
  }
}

export async function assertProperty<Ts>(
  context: TestContext,
  property: fc.Property<Ts>,
  { numRuns, examples, seed, path, endOnFailure, verbose }: PropertyParameters<Ts> = {},
): Promise<void> {
  const recorder = replayRecorder();
  const plugins = () => [...timeLimit(context), tracksEachRun(context), recorder.plugin];
  const moreRuns =
    numRuns === undefined && path === undefined ? runsFrom(runsOfThisRun()) : undefined;
  try {
    await fc.assert(
      property,
      parametersOf({ numRuns, examples, seed, path, endOnFailure, verbose }, plugins()),
    );
    if (moreRuns === undefined) return;
    await fc.assert(
      property,
      parametersOf({ numRuns: moreRuns, examples, seed, endOnFailure, verbose }, [
        ...drawsUntilTheShareForMoreRuns(context),
        ...plugins(),
      ]),
    );
  } catch (failure) {
    throw reported(failure, await runsEnded(context), recorder.replay());
  }
}
