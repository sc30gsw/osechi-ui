import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { iconBox } from "#/src/headless-look.ts";
import { rendersSomething } from "#/src/renders-something.ts";

function PersonIcon() {
  return (
    <svg
      data-avatar-placeholder-icon
      viewBox="0 0 24 24"
      {...iconBox("70%")}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20.5C4 16.4 7.6 14 12 14s8 2.4 8 6.5Z" />
    </svg>
  );
}

function initialsOf(name: string | undefined): string {
  if (typeof name !== "string") return "";
  const [first = "", second] = name.normalize("NFC").trim().split(/\s+/);
  const letters =
    second === undefined
      ? Array.from(first).slice(0, 2)
      : [first, second].map(([letter]) => letter);
  return letters.join("").toUpperCase();
}

export function AvatarPlaceholder(props: { children?: JSX.Element; name?: string }): JSX.Element {
  const given = children(() => props.children);
  return (
    <Show
      when={rendersSomething(given())}
      fallback={
        <Show when={initialsOf(props.name)} fallback={<PersonIcon />}>
          {initialsOf(props.name)}
        </Show>
      }
    >
      {given()}
    </Show>
  );
}
