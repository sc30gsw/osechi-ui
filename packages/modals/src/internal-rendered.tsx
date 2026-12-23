import type { JSX } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import type { ModalsContent } from "#/src/types.ts";

type ContentProps = { readonly content: ModalsContent };

function Called(props: ContentProps): JSX.Element {
  const given = createMemo(() => props.content);
  const rendered = createMemo(() => {
    const held = given();
    return typeof held === "function" ? held() : held;
  });
  return <>{rendered()}</>;
}

export function Rendered(props: ContentProps): JSX.Element {
  return (
    <Loading on={[props.content]}>
      <Called content={props.content} />
    </Loading>
  );
}
