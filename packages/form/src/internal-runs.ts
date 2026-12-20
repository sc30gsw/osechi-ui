import { getOwner, onCleanup } from "solid-js";
import { isThenable } from "#/src/internal-outcome.ts";
import { type Timing, timingAfter, type TimingEvent } from "#/src/internal-timing.ts";

type TimingCell = {
  read: () => { timing: Timing };
  published: () => { timing: Timing };
  write: (patch: { timing: Timing }) => void;
  stage: (patch: { timing: Timing }) => void;
};

type Scope = string | undefined;

type Runs = {
  advance: (event: TimingEvent, unseen?: boolean) => boolean;
  run: <Result, Given>(
    scope: Scope,
    start: (signal: AbortSignal) => Result | PromiseLike<Result>,
    current: (result: Result) => Given,
    superseded: () => Given,
  ) => Given | Promise<Given>;
  stop: () => void;
  disposed: () => boolean;
};

export function createRuns(
  cell: TimingCell,
  seesSame: (shown: Timing, next: Timing) => boolean,
): Runs {
  const controllers = new Map<Scope, AbortController>();
  const lifetime = { disposed: false };

  const advance = (event: TimingEvent, unseen = false): boolean => {
    if (lifetime.disposed) return false;
    const step = timingAfter(cell.read().timing, event);
    const patch = { timing: step.timing };
    if (unseen || seesSame(cell.published().timing, step.timing)) cell.stage(patch);
    else cell.write(patch);
    return step.current;
  };

  const stop = () => {
    for (const controller of controllers.values()) controller.abort();
    controllers.clear();
  };

  const owner = getOwner();
  if (owner !== null) {
    onCleanup(() => {
      lifetime.disposed = true;
      stop();
    });
  }

  const run: Runs["run"] = (scope, start, current, superseded) => {
    controllers.get(scope)?.abort();
    const controller = new AbortController();
    controllers.set(scope, controller);
    const outcome = start(controller.signal);
    advance({ kind: "start", path: scope }, !isThenable(outcome));
    const ticket = cell.read().timing.issued;
    const settle = (result: Parameters<typeof current>[0]) => {
      if (!advance({ kind: "settle", path: scope, ticket })) return superseded();
      controllers.delete(scope);
      return current(result);
    };
    if (!isThenable(outcome)) return settle(outcome);
    return Promise.resolve(outcome).then(settle, (error: unknown) => {
      advance({ kind: "settle", path: scope, ticket });
      throw error;
    });
  };

  return { advance, run, stop, disposed: () => lifetime.disposed };
}
