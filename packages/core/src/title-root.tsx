import { dynamic, type JSX } from "@solidjs/web";
import { headingOf, type HeadingOrder, headingOrders } from "#/src/headings.ts";
import type { RootGiven } from "#/src/part-props.ts";

type TitleRootGiven = {
  readonly order: HeadingOrder;
  readonly root: RootGiven;
};

export function TitleRoot(props: TitleRootGiven): JSX.Element {
  const Heading = dynamic(() =>
    headingOrders.includes(props.order) ? headingOf(props.order) : undefined,
  );
  return <Heading {...props.root} />;
}
