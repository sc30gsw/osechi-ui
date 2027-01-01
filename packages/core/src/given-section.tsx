import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";

export function GivenSection(props: { readonly given: JSX.Element; readonly own: JSX.Element }) {
  const given = children(() => props.given);
  return (
    <Show when={rendersSomething(given())} fallback={props.own}>
      {given()}
    </Show>
  );
}
