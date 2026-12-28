import { untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";

export function keepsTheFocus(own: () => unknown): (event: MouseEvent) => void {
  return (event) => {
    event.preventDefault();
    callHandler(untrack(own), event);
  };
}
