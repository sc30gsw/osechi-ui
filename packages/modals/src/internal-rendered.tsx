import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";
import type { ModalsContent } from "#/src/types.ts";

export function createRendered(content: () => ModalsContent): () => JSX.Element {
  const given = createMemo(content);
  return createMemo(() => {
    const held = given();
    return typeof held === "function" ? held() : held;
  });
}

export function Rendered(props: { readonly content: ModalsContent }): JSX.Element {
  const rendered = createRendered(() => props.content);
  return <>{rendered()}</>;
}
