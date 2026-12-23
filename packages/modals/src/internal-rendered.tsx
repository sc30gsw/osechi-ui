import type { JSX } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import type { ModalsContent } from "#/src/types.ts";

type ContentProps = { readonly content: ModalsContent };

function Called(props: ContentProps): JSX.Element {
  const rendered = createMemo(() => {
    const held = props.content;
    return typeof held === "function" ? held() : held;
  });
  return <>{rendered()}</>;
}

export function Rendered(props: ContentProps): JSX.Element {
  const given = createMemo(() => props.content);
  return (
    <Loading on={[given()]}>
      <Called content={given()} />
    </Loading>
  );
}
