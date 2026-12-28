import { dynamic, type JSX } from "@solidjs/web";
import type { RootGiven } from "#/src/part-props.ts";

type ListRootGiven = {
  readonly type: "ordered" | "unordered";
  readonly root: RootGiven;
  readonly children: JSX.Element;
};

export function ListRoot(props: ListRootGiven): JSX.Element {
  const Root = dynamic(() => (props.type === "unordered" ? "ul" : "ol"));
  return <Root {...props.root}>{props.children}</Root>;
}
