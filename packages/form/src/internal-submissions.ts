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
      const inside = cell.newest === asked ? undefined : cell.newest?.answer;
      const answer = isThenable(own)
        ? new Promise<Answer>((resolve, reject) => {
            asked.supersede = resolve;
            void Promise.resolve(own).then(resolve, reject);
            if (inside !== undefined) resolve(inside);
          })
        : (inside ?? own);
      asked.answer = answer;
      previous?.supersede?.(answer);
      return { own, answer };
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

export function createSubmissions({ advance, disposed }: SubmissionRuns) {
  const inFlight = new Set<symbol>();
  const cell: { undecided?: symbol } = {};
  const end = (submission: symbol) => {
    if (inFlight.delete(submission)) advance({ kind: "submitted" });
  };
  return {
    begin: () => {
      const submission = Symbol("submission");
      inFlight.add(submission);
      advance({ kind: "submit" });
      if (cell.undecided !== undefined) end(cell.undecided);
      cell.undecided = submission;
      return submission;
    },
    decide: (submission: symbol, handle: () => unknown) => {
      if (disposed() || cell.undecided !== submission) return;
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
