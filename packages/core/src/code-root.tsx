import { dynamic, isServer, type JSX } from "@solidjs/web";
import { merge } from "solid-js";
import type { RootGiven } from "#/src/part-props.ts";

type CodeRootGiven = {
  readonly block: boolean | undefined;
  readonly root: RootGiven;
};

const lineBreakTheParserDrops = "\n";

function writtenByTheServer(props: CodeRootGiven): RootGiven {
  return merge(props.root, {
    get children() {
      const { children } = props.root;
      return props.block ? [lineBreakTheParserDrops, children].flat() : children;
    },
  });
}

export function CodeRoot(props: CodeRootGiven): JSX.Element {
  const Root = dynamic(() => (props.block ? "pre" : "code"));
  return <Root {...(isServer ? writtenByTheServer(props) : props.root)} dir="ltr" />;
}
