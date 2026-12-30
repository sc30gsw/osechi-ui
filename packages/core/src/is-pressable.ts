import type { ValidComponent } from "@solidjs/web";
import { disabledMark } from "#/src/button-behaviour.ts";
import { componentOf, givenUnder } from "#/src/parts.ts";

type Pressed = Parameters<typeof disabledMark>[0] & {
  readonly component?: ValidComponent;
  readonly renderRoot?: unknown;
  readonly attributes?: { readonly root?: object };
};

/** Whether a part that moves as it is pressed is a link or a button that is not turned off. */
export function isPressable(props: Pressed): boolean {
  const given = (key: string) => givenUnder(props, key) ?? givenUnder(props.attributes?.root, key);
  if (disabledMark(props) || String(given("aria-disabled")) === "true") return false;
  const component = componentOf(props);
  if (component === "a") return given("href") !== undefined;
  return typeof component !== "string" || component === "button";
}
