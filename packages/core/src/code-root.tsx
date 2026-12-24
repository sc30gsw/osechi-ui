import { dynamic, type JSX } from "@solidjs/web";
import type { RootGiven } from "#/src/part-props.ts";

type CodeRootGiven = {
  readonly block: boolean | undefined;
  readonly root: RootGiven;
};

export function CodeRoot(props: CodeRootGiven): JSX.Element {
  const Root = dynamic(() => (props.block ? "pre" : "code"));
  return <Root {...props.root} dir="ltr" />;
}
