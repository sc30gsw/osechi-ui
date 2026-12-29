import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { opensOnAMiddleClick } from "#/tests/middle-click.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Button, CloseButton, IconButton, Toggle } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

function linkOf(view: () => JSX.Element): Element {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host.querySelector("a") as Element;
}

const link = { component: "a", href: "#elsewhere", "aria-label": "Elsewhere" } as const;

test.for([
  ["working Button", () => <Button {...link}>Elsewhere</Button>, true],
  ["disabled Button", () => <Button {...link} disabled children="Elsewhere" />, false],
  ["loading Button", () => <Button {...link} loading children="Elsewhere" />, false],
  ["disabled IconButton", () => <IconButton {...link} disabled />, false],
  ["disabled CloseButton", () => <CloseButton {...link} disabled />, false],
  ["working Toggle", () => <Toggle {...link}>Elsewhere</Toggle>, true],
  ["disabled Toggle", () => <Toggle {...link} disabled children="Elsewhere" />, false],
] as const)(
  "a middle click on a %s drawn as a link opens its page unless it is refused",
  async ([, view, opens]) => {
    expect(await opensOnAMiddleClick(linkOf(view))).toBe(opens);
  },
);
