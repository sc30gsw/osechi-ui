import type { JSX } from "@solidjs/web";
import { isRecord } from "#/src/box-mod.ts";
import { rendersSomething } from "#/src/renders-something.ts";

const indicators = new WeakSet<object>();

export function asIndicator(rendered: JSX.Element): JSX.Element {
  if (isRecord(rendered)) indicators.add(rendered);
  return rendered;
}

const isIndicator = (child: unknown) => isRecord(child) && indicators.has(child);

type Arranged = {
  readonly indicators: readonly JSX.Element[];
  readonly rest: readonly JSX.Element[];
};

export function arranged(children: readonly JSX.Element[]): Arranged {
  return {
    indicators: children.filter(isIndicator),
    rest: children.filter((child) => !isIndicator(child) && rendersSomething(child)),
  };
}
