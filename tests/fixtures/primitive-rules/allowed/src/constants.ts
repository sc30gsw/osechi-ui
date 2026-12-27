export const FIXTURE_INDEX = "__FIXTURE_INDEX__";

export const rootKey = Symbol("root");

export const Direction = { Up: "up", Down: "down" } as const;

export type Direction = (typeof Direction)[keyof typeof Direction];
