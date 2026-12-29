import { disabledMark } from "#/src/button-behaviour.ts";
import { componentOf, givenUnder } from "#/src/parts.ts";

export function isLinkOrButton(props: Parameters<typeof disabledMark>[0]): boolean {
  const given = (key: string) => givenUnder(props, key) ?? givenUnder(props.attributes?.root, key);
  if (disabledMark(props) || String(given("aria-disabled")) === "true") return false;
  const component = componentOf(props);
  if (component === "a") return given("href") !== undefined;
  return typeof component !== "string" || component === "button";
}
