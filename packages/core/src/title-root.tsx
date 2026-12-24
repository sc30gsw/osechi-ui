import { dynamic, type JSX } from "@solidjs/web";
import type { RootGiven } from "#/src/part-props.ts";

const orders = [1, 2, 3, 4, 5, 6] as const;

export type TitleOrder = (typeof orders)[number];

type HeadingLevel = `h${TitleOrder}`;

const levels: ReadonlySet<unknown> = new Set(orders.map(headingOf));

export function headingOf(order: TitleOrder): HeadingLevel {
  return `h${order}`;
}

export function isHeading(size: unknown): size is HeadingLevel {
  return levels.has(size);
}

type TitleRootGiven = {
  readonly order: TitleOrder;
  readonly root: RootGiven;
};

export function TitleRoot(props: TitleRootGiven): JSX.Element {
  const Heading = dynamic(() =>
    orders.includes(props.order) ? headingOf(props.order) : undefined,
  );
  return <Heading {...props.root} />;
}
