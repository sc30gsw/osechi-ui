import { numberIn } from "#/scripts/formal/tla-value.ts";
import { listed } from "#/scripts/repository.ts";

const where = "the splitter panes view";
const names = ["first", "second", "third"] as const;

export const title =
  "Three panes of a splitter with too little room for all, the first and the third collapsible, taking from the nearest";

type Vars = { sizes: object };

function closedIn({ sizes }: Vars): string[] {
  return names.filter((_name, index) => numberIn(Object.values(sizes)[index], where) === 0);
}

export function state(vars: Vars): string {
  const closed = closedIn(vars);
  if (closed.length === 0) return "Every pane is open";
  return `The ${listed(closed)} ${closed.length === 1 ? "pane is" : "panes are"} closed`;
}

const askers: Readonly<Record<string, string>> = {
  resize: "a handle moves",
  toEnd: "Home or End is pressed",
  reset: "a handle is double-clicked",
  fit: "the container is measured again",
  collapse: "a pane is asked to close",
  expand: "a pane is asked to open",
};

export function step(action: string, from: Vars, to: Vars): string {
  const asker = askers[action.split("(", 1)[0]];
  if (asker === undefined) throw new Error(`${action} is no action of the splitter panes model.`);
  const [before, after] = [closedIn(from), closedIn(to)];
  const changes = names.flatMap((name) => {
    if (before.includes(name) === after.includes(name)) return [];
    return [`the ${name} pane ${after.includes(name) ? "closes" : "opens"}`];
  });
  return changes.length === 0 ? asker : `${asker}, and ${listed(changes)}`;
}
