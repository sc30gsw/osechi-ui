import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { isGiven } from "#/src/is-given.ts";

type GivenOrProps = {
  readonly given: JSX.Element;
  readonly children: JSX.Element;
};

export function GivenOr(props: GivenOrProps) {
  const given = children(() => props.given);
  return (
    <Show when={!isGiven(given())} fallback={given()}>
      {props.children}
    </Show>
  );
}
