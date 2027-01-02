import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

export type BrowserTool = {
  readonly path?: string;
  readonly filled?: string;
  readonly room?: "some" | "wide";
  readonly turnsWithText?: boolean;
  readonly length?: number;
};

export const startTools: readonly BrowserTool[] = [
  {
    filled:
      "M1 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0ZM21 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0ZM41 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0Z",
    length: 54,
  },
  {
    path: "M4 3h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 16 17H4a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 4 3ZM7.5 3v14M3.8 6.2h1.4M3.8 8.7h1.4M3.8 11.2h1.4",
    room: "wide",
    turnsWithText: true,
  },
  { path: "M12.5 3.5 6 10l6.5 6.5", room: "some", turnsWithText: true },
  { path: "M7.5 3.5 14 10l-6.5 6.5", room: "some", turnsWithText: true },
  {
    path: "M10 1.8 3.5 4v5.5c0 4 2.7 7 6.5 8.7 3.8-1.7 6.5-4.7 6.5-8.7V4Z",
    filled: "M10 1.8v16.4c3.8-1.7 6.5-4.7 6.5-8.7V4Z",
    room: "wide",
  },
];

export const endTools: readonly BrowserTool[] = [
  { path: "M15.8 6.5a6.8 6.8 0 1 0 1 4.5M16.2 2.5v4.2H12", room: "some" },
  {
    path: "M6.5 7.5h-2v10h11v-10h-2M10 12V2M6.8 5 10 1.8 13.2 5",
    room: "wide",
  },
  { path: "M10 3v14M3 10h14", room: "some" },
  {
    path: "M9 6.5h7A2.5 2.5 0 0 1 18.5 9v7a2.5 2.5 0 0 1-2.5 2.5H9A2.5 2.5 0 0 1 6.5 16V9A2.5 2.5 0 0 1 9 6.5ZM3.5 13.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2",
    room: "wide",
  },
];

export function ToolIcon(props: { tool: BrowserTool }): JSX.Element {
  const length = () => props.tool.length ?? 20;
  return (
    <svg viewBox={`0 0 ${length()} 20`} width={`${length() / 20}em`} height="1em" fill="none">
      <Show when={props.tool.path}>
        <path
          d={props.tool.path}
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </Show>
      <Show when={props.tool.filled}>
        <path d={props.tool.filled} fill="currentColor" />
      </Show>
    </svg>
  );
}

export function AddressLock(): JSX.Element {
  return (
    <svg viewBox="0 0 20 20" width="1em" height="1em" fill="currentColor" fill-opacity="0.6">
      <path
        fill-rule="evenodd"
        d="M5.5 9V6a4.5 4.5 0 0 1 9 0v3A1.5 1.5 0 0 1 16.5 10.5v6A1.5 1.5 0 0 1 15 18H5a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 5.5 9Zm2 0h5V6a2.5 2.5 0 0 0-5 0Z"
      />
    </svg>
  );
}
