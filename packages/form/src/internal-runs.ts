import { getOwner, onCleanup } from "solid-js";
import { type Follow } from "#/src/internal-lists.ts";
import { isThenable } from "#/src/internal-outcome.ts";
import { type Timing, timingAfter, type TimingEvent } from "#/src/internal-timing.ts";

type TimingCell = {
  read: () => { timing: Timing };
  published: () => { timing: Timing };
  write: (patch: { timing: Timing }) => void;
  stage: (patch: { timing: Timing }) => void;
};

type Scope = string | undefined;

type Run = {
  readonly controller: AbortController;
  path: Scope;
  follow: Follow;
  unjudged: readonly string[];
};

type Validation<Result, Given> = {
  readonly scope: Scope;
  readonly start: (signal: AbortSignal) => Result | PromiseLike<Result>;
  readonly current: (
    result: Result,
    follow: Follow,
    unjudged: readonly string[],
  ) => Given | Promise<Given>;
  readonly superseded: (result: Result) => Given | Promise<Given>;
};

type Runs = {
  advance: (event: TimingEvent, unseen?: boolean) => boolean;
  run: <Result, Given>(validation: Validation<Result, Given>) => Given | Promise<Given>;
  wait: (path: string) => void;
  move: (errors: Follow, unjudged: string | undefined, fields?: Follow, waiting?: Follow) => void;
  stop: () => void;
  disposed: () => boolean;
};

const unmoved: Follow = (key) => key;

export function createRuns(
  cell: TimingCell,
  seesSame: (shown: Timing, next: Timing) => boolean,
): Runs {
  const running = new Map<Scope, Run>();
  const lifetime = { disposed: false };

  const advance = (event: TimingEvent, unseen = false): boolean => {
    if (lifetime.disposed) return false;
    const step = timingAfter(cell.read().timing, event);
    const patch = { timing: step.timing };
    if (unseen || seesSame(cell.published().timing, step.timing)) cell.stage(patch);
    else cell.write(patch);
    return step.current;
  };

  const publish = () => {
    const { timing } = cell.read();
    if (!lifetime.disposed && !seesSame(cell.published().timing, timing)) {
      cell.write({ timing: { ...timing } });
    }
  };

  const stop = () => {
    for (const { controller } of running.values()) controller.abort();
    running.clear();
  };

  const wait = (path: string) => {
    advance({ kind: "wait", path });
    const replaced = running.get(path);
    running.delete(path);
    replaced?.controller.abort();
  };

  const move: Runs["move"] = (errors, unjudged, fields = errors, waiting = fields) => {
    const dropped: AbortController[] = [];
    const before = Array.from(running.values());
    running.clear();
    for (const run of before) {
      const earlier = run.follow;
      run.follow = (key) => {
        const at = earlier(key);
        return at === undefined ? undefined : errors(at);
      };
      const path = run.path === undefined ? undefined : fields(run.path);
      if (run.path !== undefined && path === undefined) {
        dropped.push(run.controller);
        continue;
      }
      run.unjudged = [
        ...run.unjudged.flatMap((row) => errors(row) ?? []),
        ...(unjudged === undefined ? [] : [unjudged]),
      ];
      run.path = path;
      running.set(path, run);
    }
    advance({ kind: "move", fields, waiting });
    for (const controller of dropped) controller.abort();
  };

  const owner = getOwner();
  if (owner !== null) {
    onCleanup(() => {
      lifetime.disposed = true;
      stop();
    });
  }

  const run: Runs["run"] = ({ scope, start, current, superseded }) => {
    running.get(scope)?.controller.abort();
    const added: Run = {
      controller: new AbortController(),
      path: scope,
      follow: unmoved,
      unjudged: [],
    };
    running.set(scope, added);
    advance({ kind: "start", path: scope }, true);
    const ticket = cell.read().timing.issued;
    const dropTicket = () => {
      advance({ kind: "settle", path: added.path, ticket });
    };
    let outcome: ReturnType<typeof start>;
    let returned = false;
    try {
      outcome = start(added.controller.signal);
      returned = true;
    } finally {
      if (!returned) dropTicket();
    }
    const settle = (result: Parameters<typeof current>[0]) => {
      if (!advance({ kind: "settle", path: added.path, ticket })) return superseded(result);
      running.delete(added.path);
      return current(result, added.follow, added.unjudged);
    };
    if (!isThenable(outcome)) return settle(outcome);
    publish();
    return Promise.resolve(outcome).then(settle, (error: unknown) => {
      dropTicket();
      throw error;
    });
  };

  return { advance, run, wait, move, stop, disposed: () => lifetime.disposed };
}
