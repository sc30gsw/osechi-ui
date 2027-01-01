import { Box } from "@osechi/core";
import { compiledClass, rendersSomething } from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { children, Show } from "solid-js";

const drawn = stylex.create({ icon: { display: "contents" } });

function Glyph(props: { children: JSX.Element }): JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      width="60%"
      height="60%"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {props.children}
    </svg>
  );
}

function SunIcon(): JSX.Element {
  return (
    <Glyph>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
    </Glyph>
  );
}

function MoonIcon(): JSX.Element {
  return (
    <Glyph>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </Glyph>
  );
}

type SchemeIconProps = { scheme: "light" | "dark"; icon: JSX.Element; unstyled: boolean };

export function SchemeIcon(props: SchemeIconProps): JSX.Element {
  const icon = children(() => props.icon);
  return (
    <Box
      component="span"
      class={props.unstyled ? undefined : compiledClass(drawn.icon)}
      darkHidden={props.scheme === "light"}
      lightHidden={props.scheme === "dark"}
    >
      <Show
        when={rendersSomething(icon())}
        fallback={props.scheme === "light" ? <SunIcon /> : <MoonIcon />}
      >
        {icon()}
      </Show>
    </Box>
  );
}
