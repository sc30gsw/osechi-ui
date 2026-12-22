import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createInputStateSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createInputState.initial.value",
      says: "starts at initialState",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [value] = mount(() => library.createInputState("test-value"));
        expect(value()).toBe("test-value");
      },
    },
    {
      id: "createInputState.value.as-it-is",
      says: "stores a value as it is, an empty string, 0, false, null and undefined among them",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, onChange] = mount(() => library.createInputState<unknown>("start"));
        const stored: unknown[] = [];
        for (const next of ["test", true, "", 0, false, null, undefined]) {
          onChange(next);
          flush();
          stored.push(value());
        }
        expect(stored).toEqual(["test", true, "", 0, false, null, undefined]);
      },
    },
    {
      id: "createInputState.value.updater",
      says: "stores what a function returns for the current value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, onChange] = mount(() => library.createInputState(10));
        onChange((current) => current + 11);
        onChange((current) => current * 2);
        flush();
        expect(value()).toBe(42);
      },
    },
    {
      id: "createInputState.event.value",
      says: "stores the value of the control whose event it is given",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, onChange] = mount(() => library.createInputState(""));
        const select = document.createElement("select");
        select.append(new Option("One", "one"), new Option("Two", "two"));
        const controls = [
          Object.assign(document.createElement("input"), { value: "typed" }),
          Object.assign(document.createElement("textarea"), { value: "written" }),
          Object.assign(document.createElement("input"), { type: "radio", value: "chosen" }),
          Object.assign(select, { value: "two" }),
        ];
        const stored: string[] = [];
        for (const control of controls) {
          control.addEventListener("change", onChange, { once: true });
          control.dispatchEvent(new Event("change"));
          flush();
          stored.push(value());
        }
        expect(stored).toEqual(["typed", "written", "chosen", "two"]);
      },
    },
    {
      id: "createInputState.event.checkbox",
      says: "stores checked for a control whose type is checkbox, a custom element among them",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, onChange] = mount(() => library.createInputState<unknown>("start"));
        const stored: unknown[] = [];
        for (const tag of ["input", "fancy-checkbox"]) {
          for (const checked of [true, false]) {
            const control = document.createElement(tag);
            Object.assign(control, { type: "checkbox", value: "on", checked });
            control.addEventListener("change", onChange, { once: true });
            control.dispatchEvent(new Event("change"));
            flush();
            stored.push(value());
          }
        }
        expect(stored).toEqual([true, false, true, false]);
      },
    },
    {
      id: "createInputState.event.after-dispatch",
      says: "reads the target of an event that has already left its handler",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, onChange] = mount(() => library.createInputState(""));
        const field = Object.assign(document.createElement("input"), { value: "late" });
        const event = new Event("input");
        field.dispatchEvent(event);
        onChange(event);
        flush();
        expect(value()).toBe("late");
      },
    },
    {
      id: "createInputState.server.initial-value",
      says: "gives its first value on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const seen: string[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [value] = library.createInputState("first");
            seen.push(value());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual(["first"]);
      },
    },
  ],
};
