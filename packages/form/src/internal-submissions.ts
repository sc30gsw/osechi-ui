import { isThenable } from "#/src/internal-outcome.ts";
import { type TimingEvent } from "#/src/internal-timing.ts";

type Outcome<Answer> = Answer | Promise<Answer>;

type Asked<Answer> = {
  answer?: Outcome<Answer>;
  supersede?: (answer: Outcome<Answer>) => void;
};

export function createAnswers<Answer>() {
  const cell: { newest?: Asked<Answer> } = {};
  return {
    ask: (run: () => Outcome<Answer>) => {
      const previous = cell.newest;
      const asked: Asked<Answer> = {};
      cell.newest = asked;
      const own = run();
      const newer = () => (cell.newest === asked ? undefined : cell.newest?.answer);
      const answer = isThenable(own)
        ? new Promise<Answer>((resolve, reject) => {
            asked.supersede = resolve;
            void Promise.resolve(own).then(
              (result) => {
                asked.answer = result;
                resolve(newer() ?? result);
              },
              (error: unknown) => {
                asked.supersede = undefined;
                reject(error);
              },
            );
            const inside = newer();
            if (inside !== undefined) resolve(inside);
          })
        : (newer() ?? own);
      asked.answer = answer;
      previous?.supersede?.(answer);
      const onNewest = <Result>(
        next: (answer: Answer) => Result,
        fail?: () => Result,
        from: Outcome<Answer> = answer,
      ): Result | Promise<Result> => {
        const decide = (result: Answer) => {
          const newest = newer();
          return newest === undefined || newest === from
            ? next(result)
            : onNewest(next, fail, newest);
        };
        return isThenable(from) ? from.then(decide, fail) : decide(from);
      };
      return { own, answer, onNewest };
    },
    pending: () => {
      const { answer, supersede } = cell.newest ?? {};
      return supersede && isThenable(answer) ? answer : undefined;
    },
    forget: () => {
      cell.newest = undefined;
    },
  };
}

type SubmissionRuns = {
  readonly advance: (event: TimingEvent) => unknown;
  readonly disposed: () => boolean;
};

export function createSubmissions(runs: SubmissionRuns) {
  const inFlight = new Set<symbol>();
  const cell: { undecided?: symbol } = {};
  const isUndecided = (submission: symbol) => !runs.disposed() && cell.undecided === submission;
  const end = (submission: symbol) => {
    if (cell.undecided === submission) cell.undecided = undefined;
    if (inFlight.delete(submission)) runs.advance({ kind: "submitted" });
  };
  return {
    begin: <Judged>(judge: () => Judged) => {
      const submission = Symbol("submission");
      const replaced = cell.undecided;
      inFlight.add(submission);
      runs.advance({ kind: "submit" });
      cell.undecided = submission;
      let returned = false;
      try {
        const judged = judge();
        returned = true;
        return { submission, judged };
      } finally {
        if (!returned && cell.undecided === submission) cell.undecided = replaced;
        else if (replaced !== undefined) end(replaced);
        if (!returned) end(submission);
      }
    },
    surfaceWhileUndecided: (submission: symbol, own: unknown) => {
      void Promise.resolve(own).catch((error: unknown) => {
        if (isUndecided(submission)) throw error;
      });
    },
    decide: (submission: symbol, handle: () => unknown) => {
      if (!isUndecided(submission)) return;
      cell.undecided = undefined;
      const handled: { outcome: unknown } = { outcome: undefined };
      try {
        handled.outcome = handle();
      } finally {
        if (!isThenable(handled.outcome)) end(submission);
      }
      if (isThenable(handled.outcome)) {
        void Promise.resolve(handled.outcome).finally(() => {
          end(submission);
        });
      }
    },
    end,
    clear: () => {
      inFlight.clear();
      cell.undecided = undefined;
    },
  };
}
