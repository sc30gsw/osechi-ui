import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";

type GivenOrProps = {
  readonly given: JSX.Element;
  readonly children: JSX.Element;
};

export function GivenOr(props: GivenOrProps) {
  const given = children(() => props.given);
  const isMissing = () => {
    const made = given();
    return made === undefined;
  };
  return (
    <Show when={isMissing()} fallback={given()}>
      {props.children}
    </Show>
  );
}
