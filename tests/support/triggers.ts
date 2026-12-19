import { isDeepStrictEqual } from "node:util";

export const pullRequestEvent = "pull_request";
export const pushEvent = "push";
const mainBranch = "main";

export function events(on: unknown): string[] {
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on.map(String);
  return typeof on === "object" && on !== null ? Object.keys(on) : [];
}

const pullRequestActivities = ["opened", "synchronize", "reopened"];

type TriggerRule = {
  event: string;
  unlessRun: string;
  skipped: string;
  settings: Record<string, (value: unknown) => string[]>;
};

export const onEveryPullRequest: TriggerRule = {
  event: pullRequestEvent,
  unlessRun: "",
  skipped: "some pull requests skip the check",
  settings: {
    types: (types) =>
      types === undefined
        ? []
        : pullRequestActivities
            .filter((activity) => !(Array.isArray(types) && types.includes(activity)))
            .map((activity) => `${pullRequestEvent} types leave out ${activity}.`),
  },
};

export const onEveryPushToMain: TriggerRule = {
  event: pushEvent,
  unlessRun: ", so nothing checks main once a pull request merges",
  skipped: `some merges to ${mainBranch} skip the check`,
  settings: {
    branches: (branches) => {
      if (branches === undefined)
        return [
          `${pushEvent} sets no branches, so it runs on every branch's push; give it branches: ${JSON.stringify([mainBranch])}.`,
        ];
      return isDeepStrictEqual(branches, [mainBranch])
        ? []
        : [
            `${pushEvent} branches are ${JSON.stringify(branches)}, not ${JSON.stringify([mainBranch])}: a pattern after ${mainBranch}, such as "!${mainBranch}" or "!**", can exclude it, and no other branch's push checks ${mainBranch}.`,
          ];
    },
  },
};

export function triggerProblems(
  on: unknown,
  { event, unlessRun, skipped, settings }: TriggerRule,
): string[] {
  if (!events(on).includes(event)) return [`the workflow does not run on ${event}${unlessRun}.`];
  const trigger: unknown =
    typeof on === "object" && on !== null && !Array.isArray(on) ? Reflect.get(on, event) : null;
  if (trigger !== null && trigger !== undefined && typeof trigger !== "object")
    return [`${event} is set to ${JSON.stringify(trigger)}.`];
  const given: object = trigger ?? {};
  const narrowed = Object.keys(given)
    .filter((key) => !(key in settings))
    .map((key) => `${event} sets ${key}, so ${skipped}.`);
  const wrong = Object.entries(settings).flatMap(([key, check]) => check(Reflect.get(given, key)));
  return [...narrowed, ...wrong];
}
