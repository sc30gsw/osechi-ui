import {
  type Held,
  type StorageSignal,
  storageStep,
} from "#/packages/primitives/src/internal-storage-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type TlaValue, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Storage";
const hooks = ["first", "second", "elsewhere"] as const;
const pages = ["here", "there"] as const;

type Hook = (typeof hooks)[number];
type Page = (typeof pages)[number];
type Hold = Held<string> | undefined;
type World = { stored: string | undefined; waiting: readonly Page[]; holds: Record<Hook, Hold> };

const pageOf = (hook: Hook): Page => (hook === "elsewhere" ? "there" : "here");
const present = (value: string) => (value === "none" ? undefined : value);
const named = (value: string | undefined) => value ?? "none";

function recordIn(value: TlaValue): Readonly<Record<string, TlaValue>> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${where}: the model holds no record of its hooks.`);
  }
  return value;
}

function forEachHook<T>(value: (hook: Hook) => T): Record<Hook, T> {
  return { first: value("first"), second: value("second"), elsewhere: value("elsewhere") };
}

export function storageSuccessors(vars: Vars, step = storageStep): Successor[] {
  const refused = booleanIn(vars.refused, where);
  const secondFollows = booleanIn(vars.secondFollows, where);
  const stored = present(stringIn(vars.stored, where));
  const waiting = pages.filter(
    (page) => Array.isArray(vars.waiting) && vars.waiting.includes(page),
  );
  const phase = recordIn(vars.phase);
  const held = recordIn(vars.held);
  const holds = forEachHook((hook): Hold => {
    const at = stringIn(phase[hook], where);
    return at === "off"
      ? undefined
      : { value: present(stringIn(held[hook], where)), owes: at === "owes" };
  });
  const world: World = { stored, waiting, holds };

  const fallbackOf = (hook: Hook) =>
    hook === "second" ? present(stringIn(vars.secondDefault, where)) : "a";
  const follows = (hook: Hook) => hook !== "second" || secondFollows;
  const reaches = (page: Page, holdsNow: World["holds"]) =>
    hooks.filter((hook) => pageOf(hook) === page && holdsNow[hook] !== undefined && follows(hook));

  const told = (from: World, listeners: readonly Hook[], value: string | undefined): World => ({
    ...from,
    holds: forEachHook((hook) =>
      listeners.includes(hook)
        ? step({ kind: "hear", value }, () => fallbackOf(hook)).held
        : from.holds[hook],
    ),
  });
  const taken = (hook: Hook, signal: StorageSignal<string>): World => {
    const { held: now, stores } = step(signal, () => fallbackOf(hook));
    const next: World = { ...world, holds: { ...holds, [hook]: now } };
    if (stores === "nothing") return next;
    const text = stores === "value" ? (now.value ?? "the text of undefined") : undefined;
    const kept =
      refused || stored === text
        ? next
        : {
            ...next,
            stored: text,
            waiting: pages.filter((page) => waiting.includes(page) || page !== pageOf(hook)),
          };
    return told(kept, reaches(pageOf(hook), kept.holds), now.value);
  };
  const varsOf = (next: World): Vars => ({
    ...vars,
    stored: named(next.stored),
    waiting: [...next.waiting],
    phase: forEachHook((hook) => {
      const hold = next.holds[hook];
      if (hold === undefined) return "off";
      return hold.owes ? "owes" : "kept";
    }),
    held: forEachHook((hook) => named(next.holds[hook]?.value)),
  });

  const read = () => (refused ? undefined : stored);
  const steps = hooks.flatMap((hook): Successor[] => {
    const hold = holds[hook];
    if (hold === undefined) {
      if (refused && hook === "elsewhere") return [];
      return [
        { label: `start_${hook}`, to: varsOf(taken(hook, { kind: "start", value: read() })) },
      ];
    }
    const written = hook === "elsewhere" ? "y" : "x";
    return [
      ...(hold.owes
        ? [
            {
              label: `settle_${hook}`,
              to: varsOf(taken(hook, { kind: "settle", held: hold, read })),
            },
          ]
        : []),
      { label: `set_${hook}`, to: varsOf(taken(hook, { kind: "set", value: written })) },
      ...(hook === "elsewhere"
        ? []
        : [
            {
              label: `unset_${hook}`,
              to: varsOf(taken(hook, { kind: "set", value: undefined })),
            },
          ]),
      { label: `remove_${hook}`, to: varsOf(taken(hook, { kind: "remove" })) },
    ];
  });
  const fromNoHook = (label: string, value: string | undefined): Successor => {
    const kept =
      refused || stored === value
        ? world
        : {
            ...world,
            stored: value,
            waiting: pages.filter((page) => waiting.includes(page) || page === "there"),
          };
    return { label, to: varsOf(told(kept, reaches("here", holds), value)) };
  };
  const arrivals = waiting.map((page): Successor => {
    const heard = { ...world, waiting: waiting.filter((other) => other !== page) };
    return { label: `arrive_${page}`, to: varsOf(told(heard, reaches(page, holds), stored)) };
  });
  return [...steps, fromNoHook("write_here", "x"), fromNoHook("drop_here", undefined), ...arrivals];
}
