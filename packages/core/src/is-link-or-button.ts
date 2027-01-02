import { disabledMark } from "#/src/button-behaviour.ts";
import { componentOf, givenUnder } from "#/src/parts.ts";

type Given = Parameters<typeof disabledMark>[0];

const givenTo = (props: Given, key: string) =>
  givenUnder(props, key) ?? givenUnder(props.attributes?.root, key);

export function isDrawnAsLinkOrButton(props: Given): boolean {
  const component = componentOf(props);
  if (component === "a") return givenTo(props, "href") !== undefined;
  return typeof component !== "string" || component === "button";
}

export function isLinkOrButton(props: Given): boolean {
  if (disabledMark(props) || String(givenTo(props, "aria-disabled")) === "true") return false;
  return isDrawnAsLinkOrButton(props);
}
