import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "One node of a Tree whose children the app loads when it opens";

type TreeLoadVars = {
  status: TlaValue;
  stale: TlaValue;
};

const where = "the TreeLoad view";

const loads: Readonly<Record<string, string>> = {
  idle: "Not loaded",
  loading: "Loading",
  loaded: "Loaded",
  failed: "Failed",
};

export function state({ status, stale }: TreeLoadVars) {
  const load = loads[stringIn(status, where)];
  return booleanIn(stale, where) ? `${load}, to be loaded again` : load;
}

const steps: Readonly<Record<string, string>> = {
  expand: "you open the node",
  collapse: "you close the node",
  toggle: "you press the node",
  expandAll: "the app expands every node",
  load: "the app asks for the children",
  resolveWithChildren: "the load ends with children",
  resolveWithout: "the load ends without children",
  reject: "the load fails",
  invalidate: "the app asks for a new load next time",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the TreeLoad model.`);
  return told;
}
