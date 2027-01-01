import { dynamic, type JSX } from "@solidjs/web";
import { headingOf, type HeadingOrder, headingOrders } from "#/src/headings.ts";
import type { RootGiven } from "#/src/part-props.ts";

type TitleRootGiven = {
  readonly order: HeadingOrder | undefined;
  readonly otherwise?: "div";
  readonly root: RootGiven;
};

export function TitleRoot(props: TitleRootGiven): JSX.Element {
  const Heading = dynamic(() => {
    const order = headingOrders.find((level) => level === props.order);
    return order === undefined ? props.otherwise : headingOf(order);
  });
  return <Heading {...props.root} />;
}
