import { createRoot, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { createFocusLeave } from "#/src/focus-leave.ts";

test("the focus that leaves an element is told once, and not while it moves inside", () => {
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => host.remove());
  host.innerHTML =
    "<section><button>One</button><button>Two</button></section><button>Out</button>";
  const [one, two, out] = host.querySelectorAll("button");
  let left = 0;
  createRoot((dispose) => {
    onTestFinished(dispose);
    createFocusLeave(() => (left += 1))(host.querySelector("section") as Element);
  });
  flush();
  one?.focus();
  two?.focus();
  expect(left).toBe(0);
  out?.focus();
  expect(left).toBe(1);
});
