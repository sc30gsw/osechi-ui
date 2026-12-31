import { Match, Switch } from "solid-js";
import { iconBox } from "#/src/headless-look.ts";
import type { PresenceGlyphName } from "#/src/persona-presence.ts";

export function PresenceGlyph(props: { readonly name: PresenceGlyphName | undefined }) {
  return (
    <Switch>
      <Match when={props.name === "do-not-disturb"}>
        <svg viewBox="0 0 16 16" {...iconBox("75%")} aria-hidden="true">
          <rect x="3" y="6.75" width="10" height="2.5" rx="1.25" fill="currentColor" />
        </svg>
      </Match>
      <Match when={props.name === "blocked"}>
        <svg viewBox="0 0 16 16" {...iconBox("75%")} fill="none" aria-hidden="true">
          <path d="M4.5 11.5l7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </Match>
      <Match when={props.name === "out-of-office"}>
        <svg viewBox="0 0 16 16" {...iconBox("75%")} fill="none" aria-hidden="true">
          <path
            d="M6 4.5 9.5 8 6 11.5"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </Match>
    </Switch>
  );
}
