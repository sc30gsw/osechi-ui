import { insert, type JSX, render } from "@solidjs/web";
import {
  type Accessor,
  type Component,
  createComponent,
  createEffect,
  createMemo,
  createSignal,
  Loading,
  NotReadyError,
  onCleanup,
  runWithOwner,
  Show,
} from "solid-js";
import { expect } from "vite-plus/test";
import { placed, shadowIn, withNoEvent } from "#/spec/focus-page.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { pasteInto } from "#/spec/paste.ts";
import { lateWindowEventsPass } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { MaskOptions } from "#/src/index.ts";

const phone = "(999) 999-9999";

type Env = Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">;

function masked(
  { library, mount, flush }: Env,
  options: MaskOptions,
  prepared: { parent?: ParentNode; text?: string } = {},
) {
  const input = placed("input", prepared.parent);
  input.value = prepared.text ?? "";
  const calls: string[] = [];
  const mask = mount(() =>
    library.createMask({
      onChangeRaw: (raw, shown) => calls.push(`change ${raw} | ${shown}`),
      onComplete: (shown, raw) => calls.push(`complete ${shown} | ${raw}`),
      ...options,
    }),
  );
  mask.ref(input);
  flush();
  return {
    ...mask,
    input,
    calls,
    focus: async () => {
      input.focus();
      await lateWindowEventsPass();
    },
    seen: () => {
      flush();
      expect(mask.value()).toBe(input.value);
      return { shown: input.value, raw: mask.rawValue(), complete: mask.isComplete() };
    },
    caret: () => [input.selectionStart, input.selectionEnd],
  };
}

function browserWrites(
  input: HTMLInputElement,
  text: string,
  caret: number,
  init: InputEventInit = {},
): void {
  input.value = text;
  input.setSelectionRange(caret, caret);
  input.dispatchEvent(new InputEvent("input", { bubbles: true, ...init }));
}

type Setup = { readonly mask: string };

const ShowSetup: Component<{
  when: Setup | null;
  children: (item: Accessor<Setup>) => JSX.Element;
}> = Show;

function rendered(view: () => JSX.Element, host: Element): () => void {
  return runWithOwner(null, () => render(view, host));
}

export const createMaskSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMask.start.empty",
      says: "starts with no text, no raw value and not complete, shows nothing in the field without focus, and returns a ref and a reset",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { seen, ref, reset, calls } = masked(env, { mask: phone, alwaysShowMask: false });
        expect(seen()).toEqual({ shown: "", raw: "", complete: false });
        expect([typeof ref, typeof reset, calls]).toEqual(["function", "function", []]);
      },
    },
    {
      id: "createMask.start.always-shown",
      says: "shows the empty slots without focus with alwaysShowMask, each with slotChar, or with its own character of a longer slotChar and _ past its end, and none after the first empty slot for null or an empty string, and in a field a user empties too, whatever showMaskOnFocus is",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const shownWith = (slotChar: string | null | undefined, mask = "99/99/9999") => {
          const { shown } = masked(env, { mask, alwaysShowMask: true, slotChar }).seen();
          return shown;
        };
        expect([
          shownWith(undefined),
          shownWith("#"),
          shownWith("DD/MM/YYYY"),
          shownWith("DD/MM"),
          shownWith(null, phone),
          shownWith("", phone),
        ]).toEqual(["__/__/____", "##/##/####", "DD/MM/YYYY", "DD/MM/____", "(", "("]);
        const emptied = masked(
          env,
          { mask: "99/99", alwaysShowMask: true, showMaskOnFocus: false },
          { text: "1" },
        );
        await emptied.focus();
        await env.keyboard("{Backspace}");
        expect([emptied.seen().shown, emptied.caret()]).toEqual(["__/__", [0, 0]]);
      },
    },
    {
      id: "createMask.start.text-in-the-field",
      says: "reads the text the field holds as its value, literals and transform included, and calls nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const upper = (char: string) => char.toUpperCase();
        const plain = masked(env, { mask: "AAA", transform: upper }, { text: "abc" });
        const literals = masked(
          env,
          { mask: "(999) AAA", transform: upper },
          { text: "(123) abc" },
        );
        expect(plain.seen()).toEqual({ shown: "ABC", raw: "ABC", complete: true });
        expect(literals.seen()).toEqual({ shown: "(123) ABC", raw: "123ABC", complete: true });
        expect([plain.calls, literals.calls]).toEqual([[], []]);
      },
    },
    {
      id: "createMask.start.focused-field",
      says: "shows the empty slots at once in a field that has focus when the ref receives it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const input = placed("input");
        input.focus();
        const mask = env.mount(() => env.library.createMask({ mask: "(99)" }));
        mask.ref(input);
        env.flush();
        await lateWindowEventsPass();
        expect([input.value, input.selectionStart]).toEqual(["(__)", 1]);
      },
    },
    {
      id: "createMask.invalid.attribute",
      says: "writes aria-invalid while invalid is true, takes it away when it is false, and leaves the attribute alone when invalid is left out",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [invalid, setInvalid] = env.createSignal(true);
        const { input } = masked(env, { mask: "999", invalid });
        const before = input.getAttribute("aria-invalid");
        setInvalid(false);
        env.flush();
        const after = input.getAttribute("aria-invalid");
        const own = placed("input");
        own.setAttribute("aria-invalid", "true");
        env.mount(() => env.library.createMask({ mask: "999" })).ref(own);
        env.flush();
        expect([before, after, own.getAttribute("aria-invalid")]).toEqual(["true", null, "true"]);
      },
    },
    {
      id: "createMask.focus.nothing-typed",
      says: "shows the empty slots on focus with the caret in the first one, hides them on blur, and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret, calls } = masked(env, { mask: phone });
        await focus();
        expect([seen().shown, caret()]).toEqual(["(___) ___-____", [1, 1]]);
        input.blur();
        expect(seen()).toEqual({ shown: "", raw: "", complete: false });
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createMask.focus.typed-and-erased",
      says: "is empty again on blur once every typed character is erased",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("1{Backspace}");
        input.blur();
        expect(seen()).toEqual({ shown: "", raw: "", complete: false });
      },
    },
    {
      id: "createMask.focus.partial-value",
      says: "keeps a value that is not complete on blur, without its empty slots, and shows them on the next focus",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("1234");
        input.blur();
        const blurred = seen().shown;
        await focus();
        expect([blurred, seen().shown]).toEqual(["(123) 4", "(123) 4__-____"]);
      },
    },
    {
      id: "createMask.focus.optional-slots",
      says: "hides the empty optional slots of a complete value on blur too, and the literals of the optional part while it holds no character, and shows both again on focus",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, calls, focus, seen, caret } = masked(env, { mask: "9999 99?99 999" });
        await focus();
        await env.keyboard("12345678");
        const focused = seen();
        input.blur();
        const left = seen();
        await focus();
        await env.keyboard("9");
        expect([focused, left, seen().shown, caret()]).toEqual([
          { shown: "1234 5678 ___", raw: "12345678", complete: true },
          { shown: "1234 5678 ", raw: "12345678", complete: true },
          "1234 5678 9__",
          [11, 11],
        ]);
        expect(calls.at(-1)).toBe("change 123456789 | 1234 5678 9__");
        const hidden = masked(env, { mask: "99?-99", showMaskOnFocus: false }, { text: "12" });
        const ended = masked(env, { mask: "99?)" }, { text: "12" });
        expect([hidden.seen().shown, ended.seen().shown]).toEqual(["12", "12"]);
        await hidden.focus();
        await env.keyboard("3{Backspace}");
        hidden.input.blur();
        expect(hidden.seen()).toEqual({ shown: "12", raw: "12", complete: true });
      },
    },
    {
      id: "createMask.focus.show-mask-on-focus-off",
      says: "shows no slot on focus with showMaskOnFocus false while the field is empty, and shows them with focus while it holds a value",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: phone, showMaskOnFocus: false });
        await focus();
        const untouched = seen().shown;
        await env.keyboard("1");
        const typed = seen().shown;
        await env.keyboard("{Backspace}");
        const erased = seen().shown;
        await env.keyboard("12");
        input.blur();
        await focus();
        const focusedAgain = seen().shown;
        await env.keyboard("3");
        expect([untouched, typed, erased, focusedAgain, seen().shown]).toEqual([
          "",
          "(1__) ___-____",
          "",
          "(12_) ___-____",
          "(123) ___-____",
        ]);
      },
    },
    {
      id: "createMask.focus.auto-clear",
      says: "clears a value that is not complete on blur with autoClear and calls onChangeRaw with an empty value and the text that shows, nothing or the slots with alwaysShowMask, also when the focus comes back at once, and keeps a complete one",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const left = async (options: Partial<MaskOptions>, keys: string) => {
          const field = masked(env, { mask: "99:99", autoClear: true, ...options });
          await field.focus();
          await env.keyboard(keys);
          field.calls.length = 0;
          field.input.blur();
          await Promise.resolve();
          return [field.seen().shown, field.seen().raw, field.calls];
        };
        expect([
          await left({}, "12"),
          await left({ alwaysShowMask: true }, "12"),
          await left({}, "1234"),
          await left({ autoClear: false }, "12"),
        ]).toEqual([
          ["", "", ["change  | "]],
          ["__:__", "", ["change  | __:__"]],
          ["12:34", "1234", []],
          ["12:", "12", []],
        ]);
        const back = masked(env, { mask: "99:99", autoClear: true });
        await back.focus();
        await env.keyboard("12");
        back.calls.length = 0;
        back.input.blur();
        back.input.focus();
        await Promise.resolve();
        expect([back.seen(), back.calls]).toEqual([
          { shown: "__:__", raw: "", complete: false },
          ["change  | "],
        ]);
      },
    },
    {
      id: "createMask.focus.auto-clear-locked",
      says: "keeps an unfinished value on blur with autoClear in a field that is readOnly or disabled, and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const lock of ["readOnly", "disabled"] as const) {
          const { input, focus, seen, calls } = masked(env, { mask: "99/99", autoClear: true });
          await focus();
          await env.keyboard("12");
          calls.length = 0;
          input[lock] = true;
          input.dispatchEvent(new FocusEvent("blur"));
          await lateWindowEventsPass();
          expect([lock, seen().shown, seen().raw, calls]).toEqual([lock, "12/", "12", []]);
        }
      },
    },
    {
      id: "createMask.focus.auto-clear-at-once",
      says: "clears the text at the blur with autoClear, so a form sent in the same tick sends none of it, and calls onChangeRaw once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const form = placed("form");
        const { input, focus, seen, calls } = masked(
          env,
          { mask: "99", autoClear: true },
          { parent: form },
        );
        input.name = "code";
        const sent: unknown[] = [];
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          sent.push(new FormData(form).get("code"));
        });
        await focus();
        await env.keyboard("1");
        calls.length = 0;
        input.blur();
        form.requestSubmit();
        await Promise.resolve();
        expect([sent, seen().raw, calls]).toEqual([[""], "", ["change  | "]]);
      },
    },
    {
      id: "createMask.focus.auto-clear-hides",
      says: "shows no slots in value when the onChangeRaw of a blur with autoClear removes a field that takes the focus back in the same tick",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [shown, setShown] = createSignal(true);
        const input = document.createElement("input");
        const host = placed("div");
        const mask = env.mount(() => {
          const mask = env.library.createMask({
            mask: "99-99",
            autoClear: true,
            onChangeRaw: (raw) => {
              if (raw !== "") return;
              setShown(false);
              env.flush();
            },
          });
          const field = () => {
            mask.ref(input);
            return input;
          };
          onCleanup(
            rendered(
              () =>
                createComponent(Show<boolean>, {
                  get when() {
                    return shown();
                  },
                  get children() {
                    return createComponent(field, {});
                  },
                }),
              host,
            ),
          );
          return mask;
        });
        env.flush();
        input.focus();
        await env.keyboard("1");
        input.blur();
        input.focus();
        await lateWindowEventsPass();
        env.flush();
        expect([input.isConnected, mask.value(), mask.rawValue()]).toEqual([false, "", ""]);
      },
    },
    {
      id: "createMask.focus.auto-clear-removed",
      says: "keeps an unfinished value with autoClear when a Show takes the focused field away and createMask stays, and gives it to the next field",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [shown, setShown] = createSignal(true);
        const calls: string[] = [];
        const host = placed("div");
        const mask = env.mount(() => {
          const mask = env.library.createMask({
            mask: "99-99",
            autoClear: true,
            onChangeRaw: (raw) => calls.push(raw),
          });
          const field = () => {
            const input = document.createElement("input");
            mask.ref(input);
            return input;
          };
          onCleanup(
            rendered(
              () =>
                createComponent(Show<boolean>, {
                  get when() {
                    return shown();
                  },
                  get children() {
                    return createComponent(field, {});
                  },
                }),
              host,
            ),
          );
          return mask;
        });
        env.flush();
        host.querySelector("input")?.focus();
        await env.keyboard("12");
        setShown(false);
        env.flush();
        await lateWindowEventsPass();
        setShown(true);
        env.flush();
        expect([host.querySelector("input")?.value, mask.rawValue(), calls]).toEqual([
          "12-",
          "12",
          ["1", "12"],
        ]);
      },
    },
    {
      id: "createMask.focus.text-changed-by-a-script-before",
      says: "writes its own value on focus over the text that a script wrote without an event, with showMaskOnFocus on or off",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const focused = async (showMaskOnFocus: boolean) => {
          const { input, focus, seen } = masked(
            env,
            { mask: "99/99", showMaskOnFocus },
            { text: "12" },
          );
          input.value = "3456";
          await focus();
          const held = input.value;
          input.blur();
          return [held, seen().shown];
        };
        expect([await focused(false), await focused(true)]).toEqual([
          ["12/__", "12/"],
          ["12/__", "12/"],
        ]);
      },
    },
    {
      id: "createMask.focus.auto-clear-out-of-the-page",
      says: "keeps an unfinished value with autoClear, and its text, when the page takes the focused field out and puts it back with its ref",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls } = masked(env, { mask: "99-99", autoClear: true });
        await focus();
        await env.keyboard("12");
        calls.length = 0;
        const { parentNode } = input;
        input.remove();
        await lateWindowEventsPass();
        parentNode?.append(input);
        expect([seen(), calls]).toEqual([{ shown: "12-", raw: "12", complete: false }, []]);
      },
    },
    {
      id: "createMask.focus.removed-with-no-blur",
      says: "hides the empty slots when the focused field, or the shadow host around it, leaves the page in an engine that sends no blur for it, and shows them on the next focus",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = placed("div");
        const outer = shadowIn(page);
        const nested = shadowIn(outer.root);
        for (const [parent, removed] of [
          [page, undefined],
          [outer.root, outer.host],
          [nested.root, outer.host],
        ] as const) {
          const { input, focus, seen, calls } = masked(env, { mask: "99-99" }, { parent });
          await focus();
          await env.keyboard("12");
          calls.length = 0;
          const leaving = removed ?? input;
          withNoEvent("blur", () => leaving.remove());
          await lateWindowEventsPass();
          page.append(leaving);
          expect([seen(), calls]).toEqual([{ shown: "12-", raw: "12", complete: false }, []]);
          await focus();
          expect(seen().shown).toBe("12-__");
        }
      },
    },
    {
      id: "createMask.focus.auto-clear-moved",
      says: "clears an unfinished value with autoClear once when the focused field moves in the page and loses focus with no blur",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls } = masked(env, { mask: "99-99", autoClear: true });
        await focus();
        await env.keyboard("12");
        calls.length = 0;
        withNoEvent("blur", () => {
          input.remove();
          placed("div").append(input);
        });
        await lateWindowEventsPass();
        expect([seen(), calls]).toEqual([{ shown: "", raw: "", complete: false }, ["change  | "]]);
      },
    },
    {
      id: "createMask.focus.text-changed-by-a-script",
      says: "reads on blur the text that a script wrote into the field without an event, and calls onChangeRaw for it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls } = masked(env, { mask: phone });
        await focus();
        input.value = "5551234567";
        input.blur();
        expect(seen()).toEqual({ shown: "(555) 123-4567", raw: "5551234567", complete: true });
        input.value = "";
        await focus();
        input.value = "";
        input.blur();
        expect(seen().raw).toBe("");
        expect(calls).toEqual([
          "change 5551234567 | (555) 123-4567",
          "complete (555) 123-4567 | 5551234567",
          "change  | ",
        ]);
      },
    },
    {
      id: "createMask.caret.outside-the-value",
      says: "puts a caret that a click leaves before the first slot or past the value at the end of the value, and keeps a selection",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("123");
        const end = caret();
        input.setSelectionRange(0, 0);
        input.dispatchEvent(new MouseEvent("mouseup"));
        const before = caret();
        input.setSelectionRange(14, 14);
        input.dispatchEvent(new MouseEvent("mousedown"));
        await lateWindowEventsPass();
        const past = caret();
        input.setSelectionRange(0, 14);
        input.dispatchEvent(new MouseEvent("mousedown"));
        await lateWindowEventsPass();
        input.dispatchEvent(new MouseEvent("mouseup"));
        expect([end, before, past, caret()]).toEqual([
          [6, 6],
          [6, 6],
          [6, 6],
          [0, 14],
        ]);
      },
    },
    {
      id: "createMask.caret.real-click",
      says: "puts the caret at the end of the value after a click in the empty part of the field",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, caret } = masked(env, { mask: phone }, { text: "12" });
        await env.click(input);
        await lateWindowEventsPass();
        expect(caret()).toEqual([3, 3]);
      },
    },
    {
      id: "createMask.caret.arrows",
      says: "steps over literals with the arrow keys, goes where the browser goes among slots, and leaves an arrow with Shift, Ctrl or a selection to the browser",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("123456");
        const visited: unknown[] = [];
        const from = async (start: number, end: number, keys: string) => {
          input.setSelectionRange(start, end);
          await env.keyboard(keys);
          visited.push(caret());
        };
        await from(6, 6, "{ArrowLeft}");
        await from(3, 3, "{ArrowRight}");
        await from(7, 7, "{ArrowRight}");
        await from(7, 7, "{ArrowLeft}");
        await from(1, 1, "{ArrowLeft}");
        await from(3, 7, "{ArrowRight}");
        await from(3, 3, "{Shift>}{ArrowRight}{/Shift}");
        expect(visited).toEqual([
          [4, 4],
          [6, 6],
          [8, 8],
          [6, 6],
          [0, 0],
          [7, 7],
          [3, 4],
        ]);
      },
    },
    {
      id: "createMask.caret.shadow-root",
      says: "keeps the caret in a field inside a shadow root",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const field = masked(env, { mask: phone }, { parent: shadowIn().root });
        await field.focus();
        await env.keyboard("12");
        expect([field.seen().shown, field.caret()]).toEqual(["(12_) ___-____", [3, 3]]);
      },
    },
    {
      id: "createMask.type.fills",
      says: "fills the slots as keys are pressed, writes the literals by itself, and calls onChangeRaw for each and onComplete once, with the text that shows without focus, when the last slot fills and never when every slot is optional",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, seen, calls } = masked(env, { mask: "(9) 99" });
        await focus();
        await env.keyboard("1234");
        expect(seen()).toEqual({ shown: "(1) 23", raw: "123", complete: true });
        expect(calls).toEqual([
          "change 1 | (1) __",
          "change 12 | (1) 2_",
          "change 123 | (1) 23",
          "complete (1) 23 | 123",
        ]);
        const optional = masked(env, { mask: "?99" });
        await optional.focus();
        await env.keyboard("12{Backspace}{Backspace}3{Backspace}");
        optional.input.blur();
        await optional.focus();
        await env.keyboard("4");
        expect(optional.calls.filter((call) => call.startsWith("complete"))).toEqual([]);
        const extension = masked(env, { mask: "99? x9" });
        await extension.focus();
        await env.keyboard("12");
        expect([extension.seen().shown, extension.calls.at(-1)]).toEqual([
          "12 x_",
          "complete 12 | 12",
        ]);
      },
    },
    {
      id: "createMask.type.placeholders-are-not-text",
      says: "never reads an empty slot back as typed text, with a literal that a slot would take and with a slotChar that a slot takes",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const date = masked(env, { mask: "99.08.2026" });
        await date.focus();
        const shown = [date.seen().shown];
        for (const key of ["0", "1"]) {
          await env.keyboard(key);
          shown.push(date.seen().shown);
        }
        const zeros = masked(env, { mask: "99-99", slotChar: "0" });
        await zeros.focus();
        browserWrites(zeros.input, "100-00", 1);
        expect([shown, date.calls.at(-1), zeros.seen()]).toEqual([
          ["__.08.2026", "0_.08.2026", "01.08.2026"],
          "complete 01.08.2026 | 01",
          { shown: "10-00", raw: "1", complete: false },
        ]);
      },
    },
    {
      id: "createMask.type.refuses",
      says: "changes nothing for a character that no slot from the caret on takes, and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, seen, calls, caret } = masked(env, { mask: "a-9" });
        await focus();
        await env.keyboard("-");
        expect([seen().shown, calls]).toEqual(["_-_", []]);
        await env.keyboard("bc2");
        calls.length = 0;
        await env.keyboard("3");
        expect([seen().shown, calls, caret()]).toEqual(["b-2", [], [3, 3]]);
      },
    },
    {
      id: "createMask.type.passes-over",
      says: "puts a character that the next slot does not take into the first slot after it that does, shows the slots passed over as empty ones, or as spaces without a slotChar, and fills them when a character is typed there",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls, caret } = masked(env, { mask: "aa-99" });
        await focus();
        await env.keyboard("1");
        const passed = [seen(), caret(), calls.at(-1)];
        input.setSelectionRange(0, 0);
        await env.keyboard("bc");
        expect([passed, seen().shown, caret()]).toEqual([
          [{ shown: "__-1_", raw: "1", complete: false }, [4, 4], "change 1 | __-1_"],
          "bc-1_",
          [3, 3],
        ]);
        const bare = masked(env, { mask: "aa-99", slotChar: null });
        await bare.focus();
        await env.keyboard("1");
        expect(bare.seen().shown).toBe("  -1");
      },
    },
    {
      id: "createMask.type.moves-on",
      says: "moves the characters behind the caret one slot on, and drops one that its next slot does not take, while an erasing moves it to the next slot that takes it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: "99a9" });
        await focus();
        await env.keyboard("12b3");
        input.setSelectionRange(0, 0);
        await env.keyboard("9");
        const typed = seen();
        await env.keyboard("{Control>}z{/Control}");
        input.setSelectionRange(1, 1);
        await env.keyboard("{Backspace}");
        expect([typed, seen()]).toEqual([
          { shown: "91b3", raw: "91b3", complete: true },
          { shown: "2_b3", raw: "2b3", complete: false },
        ]);
      },
    },
    {
      id: "createMask.type.in-the-middle",
      says: "puts a character in at the caret, moves the ones after it on, and replaces a selection",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("12456");
        input.setSelectionRange(3, 3);
        await env.keyboard("3");
        const inserted = [seen().shown, caret()];
        input.setSelectionRange(2, 7);
        await env.keyboard("9");
        expect([inserted, [seen().shown, caret()]]).toEqual([
          ["(123) 456-____", [6, 6]],
          ["(195) 6__-____", [3, 3]],
        ]);
      },
    },
    {
      id: "createMask.type.transform-once",
      says: "gives each character that comes in to transform once, before its slot tests it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const given: string[] = [];
        const { input, focus, seen } = masked(env, {
          mask: "AA-AA",
          transform: (char) => {
            given.push(char);
            return char === "ß" ? "SS" : char.toUpperCase();
          },
        });
        await focus();
        await env.keyboard("ab");
        const typed = [seen().shown, given.join("")];
        browserWrites(input, "AB-ß__", 4);
        expect([typed, seen().shown]).toEqual([["AB-__", "ab"], "AB-SS"]);
      },
    },
    {
      id: "createMask.type.read-only",
      says: "changes nothing in a field that is readOnly, for a key, an erasing, a paste and an undo",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls } = masked(env, { mask: "99-99" });
        await focus();
        await env.keyboard("12");
        calls.length = 0;
        input.readOnly = true;
        await env.keyboard("3{Backspace}{Delete}{Control>}z{/Control}");
        pasteInto(input, "4");
        expect([seen().raw, calls]).toEqual(["12", []]);
      },
    },
    {
      id: "createMask.erase.backspace",
      says: "takes the character before the caret with Backspace, over literals, and the selected ones, and changes nothing before the first slot",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret, calls } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("1234567");
        const erased = async (start: number, end: number) => {
          input.setSelectionRange(start, end);
          await env.keyboard("{Backspace}");
          return [seen().raw, caret()];
        };
        expect(await erased(6, 6)).toEqual(["124567", [3, 3]]);
        expect(await erased(2, 7)).toEqual(["167", [2, 2]]);
        calls.length = 0;
        expect([await erased(1, 1), calls]).toEqual([["167", [1, 1]], []]);
      },
    },
    {
      id: "createMask.erase.to-the-start",
      says: "takes every character before the caret with Ctrl or Cmd and Backspace, puts the caret in the first slot, and takes only the selected ones when there is a selection",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("1234567");
        input.setSelectionRange(8, 9);
        await env.keyboard("{Control>}{Backspace}{/Control}");
        const selected = seen().raw;
        input.setSelectionRange(7, 7);
        await env.keyboard("{Meta>}{Backspace}{/Meta}");
        expect([selected, seen().raw, caret()]).toEqual(["123457", "57", [1, 1]]);
      },
    },
    {
      id: "createMask.erase.delete",
      says: "takes the character after the caret with Delete, over literals, and the selected ones, and changes nothing past the value",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret, calls } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("1234567");
        const erased = async (start: number, end: number) => {
          input.setSelectionRange(start, end);
          await env.keyboard("{Delete}");
          return [seen().raw, caret()];
        };
        expect(await erased(4, 4)).toEqual(["123567", [4, 4]]);
        expect(await erased(2, 7)).toEqual(["167", [2, 2]]);
        calls.length = 0;
        expect([await erased(5, 5), calls]).toEqual([["167", [5, 5]], []]);
      },
    },
    {
      id: "createMask.erase.without-a-key",
      says: "takes a character when a phone's keyboard erases a literal and sends no key, back or forward",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("1234");
        browserWrites(input, "(123)4__-____", 5, { inputType: "deleteContentBackward" });
        const back = [seen().raw, caret()];
        browserWrites(input, "(124 ___-____", 4, { inputType: "deleteContentForward" });
        expect([back, seen().raw]).toEqual([["124", [3, 3]], "124"]);
      },
    },
    {
      id: "createMask.text.without-a-key",
      says: "leaves a keydown that names no key alone, and reads the text a fill-in writes",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { input, seen, calls } = masked(env, { mask: "a9a 9a9", slotChar: null });
        const event = new Event("keydown", { bubbles: true, cancelable: true });
        input.dispatchEvent(event);
        expect([event.defaultPrevented, calls]).toEqual([false, []]);
        browserWrites(input, "K1A0B1", 6);
        expect(seen()).toEqual({ shown: "K1A 0B1", raw: "K1A0B1", complete: true });
        expect(calls).toEqual(["change K1A0B1 | K1A 0B1", "complete K1A 0B1 | K1A0B1"]);
      },
    },
    {
      id: "createMask.text.fill-in-over-slots",
      says: "reads every character of a fill-in that writes over a focused field, the first ones too when they are equal to its empty slots, and no empty slot when an input method or an `insertText` event writes, when text comes after the slots, or when an event comes with no change",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const zeros = (mask: string) => masked(env, { mask, slotChar: "0" });
        const filled = async (mask: string, text: string, inputType?: string) => {
          const field = zeros(mask);
          await field.focus();
          browserWrites(field.input, text, text.length, { inputType });
          return [field.seen().shown, field.seen().raw];
        };
        expect([
          await filled("9999", "0123"),
          await filled("9999", "0123", "insertReplacementText"),
          await filled("99/99/9999", "01/02/2026"),
          await filled("9999", "05"),
        ]).toEqual([
          ["0123", "0123"],
          ["0123", "0123"],
          ["01/02/2026", "01022026"],
          ["0500", "05"],
        ]);
        const { input, focus, seen, calls } = zeros("9999");
        await focus();
        await env.keyboard("12");
        browserWrites(input, "1203", 4);
        const refilled = seen().raw;
        await env.keyboard("{Backspace}{Backspace}");
        calls.length = 0;
        browserWrites(input, "1200", 4);
        browserWrites(input, "12005", 5);
        expect([refilled, seen().raw, calls]).toEqual(["1203", "125", ["change 125 | 1250"]]);
        const typed = await filled("9999", "05", "insertText");
        const composed = zeros("9999");
        await composed.focus();
        composed.input.dispatchEvent(new CompositionEvent("compositionstart"));
        browserWrites(composed.input, "05", 2, { isComposing: true });
        composed.input.dispatchEvent(new CompositionEvent("compositionend"));
        expect([typed, composed.seen().raw]).toEqual([["5000", "5"], "5"]);
      },
    },
    {
      id: "createMask.text.fill-in-over-value",
      says: "reads the digits that belong to the mask as literals in a fill-in that keeps the text a field holds before them",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const refilled = async (mask: string, typed: string, text: string, inputType?: string) => {
          const field = masked(env, { mask });
          await field.focus();
          await env.keyboard(typed);
          browserWrites(field.input, text, text.length, { inputType });
          return field.seen();
        };
        const month = { shown: "12/2027", raw: "1227", complete: true };
        const day = { shown: "01/02/2027", raw: "010227", complete: true };
        for (const inputType of [undefined, "insertReplacementText"]) {
          expect([
            await refilled("99/2099", "12", "12/2027", inputType),
            await refilled("99/2099", "1225", "12/2027", inputType),
            await refilled("99/99/2099", "0102", "01/02/2027", inputType),
            await refilled("99/99/2099", "010226", "01/02/2027", inputType),
          ]).toEqual([month, month, day, day]);
        }
      },
    },
    {
      id: "createMask.text.cut",
      says: "puts the caret where a cut took text away, in a full value and in one with empty slots, and at its start when it took literals only",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const cut = async (keys: string, start: number, end: number) => {
          const field = masked(env, { mask: phone });
          await field.focus();
          await env.keyboard(keys);
          field.input.setSelectionRange(start, end);
          await env.keyboard("{Control>}x{/Control}");
          return [field.seen().raw, field.caret()];
        };
        expect([
          await cut("3334445555", 6, 9),
          await cut("12345", 6, 7),
          await cut("12345", 4, 6),
        ]).toEqual([
          ["3335555", [6, 6]],
          ["1235", [6, 6]],
          ["12345", [4, 4]],
        ]);
      },
    },
    {
      id: "createMask.text.among-equal-characters",
      says: "puts the caret after text written without a key among equal characters",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: "9999" });
        await focus();
        await env.keyboard("333");
        browserWrites(input, "3333_", 2, { inputType: "insertText" });
        expect([seen().raw, caret()]).toEqual(["3333", [2, 2]]);
      },
    },
    {
      id: "createMask.text.composition",
      says: "leaves the field alone while an input method composes, keys included, and reads the text when the composition ends",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls } = masked(env, {
          mask: "99-99",
          transform: (char) => char.normalize("NFKC"),
        });
        await focus();
        input.dispatchEvent(new CompositionEvent("compositionstart"));
        const key = new KeyboardEvent("keydown", { key: "1", isComposing: true, cancelable: true });
        input.dispatchEvent(key);
        browserWrites(input, "１２__-__", 2, { isComposing: true });
        expect([input.value, key.defaultPrevented, calls]).toEqual(["１２__-__", false, []]);
        input.dispatchEvent(new CompositionEvent("compositionend", { data: "１２" }));
        expect([seen().shown, calls]).toEqual(["12-__", ["change 12 | 12-__"]]);
      },
    },
    {
      id: "createMask.text.composition-mask-changes",
      says: "leaves the field alone when the mask changes while an input method composes, and puts the text in the new mask when the composition ends",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const composed = async (mask: string, next: string, keys: string, ends: string) => {
          const [pattern, setPattern] = env.createSignal(mask);
          const { input, focus, seen, caret } = masked(env, { mask: pattern });
          await focus();
          await env.keyboard(keys);
          input.dispatchEvent(new CompositionEvent("compositionstart"));
          const composing = `${ends}${input.value.slice(ends.length)}`;
          browserWrites(input, composing, ends.length, { isComposing: true });
          setPattern(next);
          env.flush();
          expect(input.value).toBe(composing);
          input.dispatchEvent(new CompositionEvent("compositionend"));
          return [seen().shown, seen().raw, caret()];
        };
        expect([
          await composed("aa-aa", "aa.aa", "a", "ab"),
          await composed("aa-aa", "(a) aaa", "a", "ab"),
          await composed("aa-aa", "a.a", "a", "a"),
        ]).toEqual([
          ["ab.__", "ab", [3, 3]],
          ["(a) b__", "ab", [5, 5]],
          ["a._", "a", [2, 2]],
        ]);
      },
    },
    {
      id: "createMask.text.composition-blur",
      says: "follows a mask that changes after a blur ended a composition with no compositionend, and keeps the composed text",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [mask, setMask] = env.createSignal("aa");
        const { input, focus, seen } = masked(env, { mask });
        await focus();
        await env.keyboard("a");
        input.dispatchEvent(new CompositionEvent("compositionstart"));
        browserWrites(input, "ab", 2, { isComposing: true });
        input.blur();
        setMask("a-a");
        expect(seen()).toEqual({ shown: "a-b", raw: "ab", complete: true });
      },
    },
    {
      id: "createMask.text.composition-reset",
      says: "follows a mask that changes in a focused field after a reset broke a composition off with no compositionend",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [mask, setMask] = env.createSignal("aa-aa");
        const { input, focus, reset, seen } = masked(env, { mask, alwaysShowMask: true });
        await focus();
        await env.keyboard("a");
        input.dispatchEvent(new CompositionEvent("compositionstart"));
        browserWrites(input, "ab_-__", 2, { isComposing: true });
        reset();
        setMask("aa.aa");
        expect(seen()).toEqual({ shown: "__.__", raw: "", complete: false });
      },
    },
    {
      id: "createMask.text.first-character-like-a-literal",
      says: "puts one character that a phone's keyboard writes into the first slot, where the mask starts with the same character as a literal",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: "1 (999)" });
        await focus();
        browserWrites(input, "11 (___)", 1, { inputType: "insertText", data: "1" });
        expect(seen()).toEqual({ shown: "1 (1__)", raw: "1", complete: false });
      },
    },
    {
      id: "createMask.paste.at-the-caret",
      says: "puts pasted text in at the caret or in place of the selection, without what fits no slot, and the caret after it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("3335555");
        input.setSelectionRange(4, 4);
        pasteInto(input, "4-4x4");
        const inserted = [seen().shown, caret()];
        input.setSelectionRange(1, 9);
        pasteInto(input, "12");
        expect([inserted, seen().raw, caret()]).toEqual([
          ["(333) 444-5555", [10, 10]],
          "125555",
          [3, 3],
        ]);
      },
    },
    {
      id: "createMask.paste.with-its-literals",
      says: "reads a pasted or filled-in text that starts with the mask's first literal as masked text, so a digit of the literals is no character of the value, by the mask that modify gives for it too",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, reset } = masked(env, { mask: "+1 (999) 999-9999" });
        await focus();
        pasteInto(input, "+1 (555) 123-4567");
        const whole = seen().raw;
        reset();
        browserWrites(input, "+15551234567", 12);
        const filled = seen().raw;
        reset();
        pasteInto(input, "5551234567");
        expect([whole, filled, seen().raw]).toEqual(["5551234567", "5551234567", "5551234567"]);
        const longer = masked(env, {
          mask: "+1 (999)",
          modify: (raw) => (raw.startsWith("5") ? { mask: "+1 (999) 999" } : undefined),
        });
        pasteInto(longer.input, "+1 (555) 123");
        expect(longer.seen().raw).toBe("555123");
      },
    },
    {
      id: "createMask.paste.digit-of-a-literal",
      says: "keeps a first character equal to one of the mask's literals in a fill-in and a paste that bring other literals, and reads the literals only all together, where another one stands beside them in the text or the text has more characters than slots",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, reset } = masked(env, { mask: "+7 (999) 999-99-99" });
        await focus();
        const whole = "+7 (701) 123-45-67";
        browserWrites(input, whole, whole.length);
        const read = [seen().shown];
        for (const text of [
          whole,
          "701 123-45-67",
          "+77011234567",
          "7 701 123-45-67",
          "77011234567",
        ]) {
          reset();
          pasteInto(input, text);
          read.push(seen().shown);
        }
        expect(read).toEqual([whole, whole, whole, whole, whole, whole]);
        const shownFor = async (mask: string, text: string) => {
          const field = masked(env, { mask });
          await field.focus();
          browserWrites(field.input, text, text.length);
          const filled = field.seen().shown;
          field.reset();
          pasteInto(field.input, text);
          return [filled, field.seen().shown];
        };
        const cases = [
          ["+\\91 99999 99999", "+91 91234 56789", "+91 91234 56789"],
          ["+\\91 99999 99999", "91234 56789", "+91 91234 56789"],
          ["+3\\9 999 999 9999", "+39 392 123 4567", "+39 392 123 4567"],
          ["+3\\9 999 999 9999", "392 123 4567", "+39 392 123 4567"],
          ["99/2099", "12/25", "12/2025"],
          ["99/2099", "12/2025", "12/2025"],
          ["99/99/2099", "01/02/27", "01/02/2027"],
        ] as const;
        for (const [mask, text, shown] of cases) {
          expect([mask, text, await shownFor(mask, text)]).toEqual([mask, text, [shown, shown]]);
        }
      },
    },
    {
      id: "createMask.text.fill-in-of-the-same-value",
      says: "changes nothing when a fill-in writes the value that the field holds, with or without the literal behind it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, calls } = masked(env, { mask: "99/99" });
        await focus();
        await env.keyboard("12");
        calls.length = 0;
        browserWrites(input, "12/", 3);
        browserWrites(input, "12", 2);
        expect([seen().shown, calls]).toEqual(["12/__", []]);
      },
    },
    {
      id: "createMask.history.undo",
      says: "undoes the last change with Ctrl or Cmd and Z and puts the caret back, one change at a time, and leaves the field and its selection as they are when none is left",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("123");
        input.setSelectionRange(3, 3);
        await env.keyboard("{Backspace}");
        const erased = seen().raw;
        await env.keyboard("{Control>}z{/Control}");
        const back = [seen().raw, caret()];
        await env.keyboard("{Meta>}zzzz{/Meta}");
        const undone = seen().raw;
        input.setSelectionRange(2, 7);
        await env.keyboard("{Control>}z{/Control}");
        expect([erased, back, undone, caret()]).toEqual(["13", ["123", [3, 3]], "", [2, 7]]);
      },
    },
    {
      id: "createMask.history.undo-fill-in",
      says: "puts the caret back in the first slot when Ctrl and Z undoes a fill-in over an empty field",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: "+1 (999) 999-9999" });
        await focus();
        const empty = caret();
        const text = "+1 (555) 123-4567";
        browserWrites(input, text, text.length);
        const filled = seen().raw;
        await env.keyboard("{Control>}z{/Control}");
        expect([empty, filled, seen().raw, caret()]).toEqual([[4, 4], "5551234567", "", [4, 4]]);
      },
    },
    {
      id: "createMask.history.undo-before-the-value",
      says: "puts the caret back among the characters before the first slot when Ctrl and Z undoes text an input method put there in a field that holds a value",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("123");
        const { shown } = seen();
        browserWrites(input, `9${shown}`, 1, { inputType: "insertCompositionText" });
        const typed = seen().raw;
        await env.keyboard("{Control>}z{/Control}");
        expect([typed, seen().raw, caret()]).toEqual(["9123", "123", [0, 0]]);
      },
    },
    {
      id: "createMask.history.redo",
      says: "redoes with Ctrl or Cmd, Shift and Z, and with Ctrl or Cmd and Y, until a new change",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, seen } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("12{Control>}z{/Control}");
        const undone = seen().raw;
        await env.keyboard("{Control>}{Shift>}Z{/Shift}{/Control}");
        const shiftZ = seen().raw;
        await env.keyboard("{Control>}zy{/Control}");
        const y = seen().raw;
        await env.keyboard("{Control>}z{/Control}9{Control>}y{/Control}");
        expect([undone, shiftZ, y, seen().raw]).toEqual(["1", "12", "12", "19"]);
      },
    },
    {
      id: "createMask.history.no-change-no-step",
      says: "keeps no step for a key that changed nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: "99" });
        await focus();
        await env.keyboard("12");
        input.setSelectionRange(0, 0);
        await env.keyboard("{Control>}{Backspace}{/Control}{Control>}z{/Control}");
        expect(seen().raw).toBe("1");
      },
    },
    {
      id: "createMask.history.limit",
      says: "keeps the last 100 changes",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen } = masked(env, { mask: "9".repeat(110) });
        await focus();
        const press = (key: string, init?: KeyboardEventInit) =>
          input.dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true, ...init }));
        for (let typed = 0; typed < 105; typed += 1) press("1");
        for (let undone = 0; undone < 105; undone += 1) press("z", { ctrlKey: true });
        expect(seen().raw).toBe("1".repeat(5));
      },
    },
    {
      id: "createMask.reset.clears",
      says: "clears the text and the history, calls onChangeRaw with an empty value and the text that shows when there was a value, and nothing in an empty field, and goes back to the slots with alwaysShowMask, with the caret in the first one",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, seen, reset, calls } = masked(env, { mask: "999" });
        reset();
        expect([seen().raw, calls]).toEqual(["", []]);
        await focus();
        await env.keyboard("1");
        reset();
        expect(calls).toEqual(["change 1 | 1__", "change  | ___"]);
        expect(seen()).toEqual({ shown: "___", raw: "", complete: false });
        await env.keyboard("{Control>}z{/Control}");
        expect(seen().raw).toBe("");
        const always = masked(env, { mask: "(99", alwaysShowMask: true }, { text: "12" });
        await always.focus();
        always.reset();
        expect([always.seen().shown, always.caret()]).toEqual(["(__", [1, 1]]);
      },
    },
    {
      id: "createMask.set-value.writes",
      says: "setValue puts a raw value into the mask, after transform and without what no slot takes, clears the history, puts the caret at its end and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, seen, caret, setValue, calls } = masked(env, {
          mask: "AA-99",
          transform: (char) => char.toUpperCase(),
        });
        setValue("ab12");
        const blurred = seen();
        await focus();
        await env.keyboard("{Backspace}");
        calls.length = 0;
        setValue("c?d3");
        const focused = [seen(), caret()];
        await env.keyboard("{Control>}z{/Control}");
        expect([blurred, focused, seen().raw, calls]).toEqual([
          { shown: "AB-12", raw: "AB12", complete: true },
          [{ shown: "CD-3_", raw: "CD3", complete: false }, [4, 4]],
          "CD3",
          [],
        ]);
        setValue("");
        expect(seen().shown).toBe("__-__");
      },
    },
    {
      id: "createMask.set-value.in-a-blur",
      says: "setValue and reset in a blur listener come after the clearing of autoClear, which is told once, and setValue stays",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const left = async (
          act: (mask: { setValue: (raw: string) => void; reset: () => void }) => void,
        ) => {
          const field = masked(env, { mask: "99/99", autoClear: true });
          field.input.addEventListener("blur", () => act(field));
          await field.focus();
          await env.keyboard("1");
          field.calls.length = 0;
          field.input.blur();
          await Promise.resolve();
          return [field.seen().raw, field.calls];
        };
        expect([
          await left((mask) => mask.setValue("34")),
          await left((mask) => mask.setValue("1234")),
          await left((mask) => mask.reset()),
        ]).toEqual([
          ["34", ["change  | "]],
          ["1234", ["change  | "]],
          ["", ["change  | "]],
        ]);
      },
    },
    {
      id: "createMask.set-value.with-a-new-mask",
      says: "setValue loses no character when the same handler gives the mask that the value needs",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [mask, setMask] = env.createSignal("999");
        const { setValue, seen } = masked(env, { mask });
        setMask("99-99-9");
        setValue("12345");
        expect(seen()).toEqual({ shown: "12-34-5", raw: "12345", complete: true });
      },
    },
    {
      id: "createMask.options.modify-reads-a-signal",
      says: "a modify and a transform may read a signal, with text in the field when it takes the ref and in setValue",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [mask, setMask] = env.createSignal("99-99");
        const { setValue, seen } = masked(
          env,
          {
            mask: "9999",
            modify: () => ({ mask: mask() }),
            transform: (char) => (mask() === "" ? "" : char),
          },
          { text: "1234" },
        );
        const read = seen().shown;
        setMask("9.999");
        const live = seen().shown;
        env.mount(() =>
          createEffect(
            () => undefined,
            () => setValue("567"),
          ),
        );
        expect([read, live, seen().shown]).toEqual(["12-34", "1.234", "5.67"]);
      },
    },
    {
      id: "createMask.options.live",
      says: "fits the value again when the mask, a token or the slot character changes, and calls nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [mask, setMask] = env.createSignal("999-999");
        const [hex, setHex] = env.createSignal(/[0-9]/);
        const [slotChar, setSlotChar] = env.createSignal("_");
        const { seen, calls } = masked(
          env,
          { mask, slotChar, alwaysShowMask: true, tokens: () => ({ h: hex() }) },
          { text: "123456" },
        );
        const shown = [seen().shown];
        setMask("99/99/99/99");
        shown.push(seen().shown);
        setSlotChar("*");
        shown.push(seen().shown);
        setMask("hh-hh");
        shown.push(seen().shown);
        setHex(/[4-6]/);
        shown.push(seen().shown);
        expect([shown, calls]).toEqual([
          ["123-456", "12/34/56/__", "12/34/56/**", "12-34", "45-6*"],
          [],
        ]);
      },
    },
    {
      id: "createMask.options.loading",
      says: "with a mask that is still loading the page waits, then the text in the field is read, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const answer = Promise.withResolvers<string>();
        const host = placed("div");
        const page = { bodies: 0 };
        const input = document.createElement("input");
        input.value = "12";
        const Field = () => {
          page.bodies += 1;
          const mask = createMemo(() => answer.promise);
          const { ref, value } = library.createMask({ mask });
          ref(input);
          const shown = document.createElement("p");
          insert(shown, () => value());
          return [input, shown];
        };
        mount(() =>
          onCleanup(
            render(
              () =>
                createComponent(Loading, {
                  fallback: "loading",
                  get children() {
                    return createComponent(Field, {});
                  },
                }),
              host,
            ),
          ),
        );
        expect(host.textContent).toBe("loading");
        answer.resolve("9-9");
        await answer.promise;
        flush();
        expect([host.textContent, input.value, page.bodies]).toEqual(["1-2", "1-2", 1]);
      },
    },
    {
      id: "createMask.options.loading-again",
      says: "keeps the mask on the page while the next one loads, for a typed key too, and then fits the value to the next",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const next = Promise.withResolvers<string>();
        const [asked, setAsked] = env.createSignal(false);
        const input = placed("input");
        const mask = env.mount(() => {
          const pattern = createMemo(() => (asked() ? next.promise : "99-99"));
          return env.library.createMask({ mask: pattern });
        });
        mask.ref(input);
        env.flush();
        input.focus();
        await env.keyboard("1");
        setAsked(true);
        env.flush();
        await env.keyboard("23");
        expect(input.value).toBe("12-3_");
        next.resolve("9.999");
        await next.promise;
        env.flush();
        expect([input.value, mask.rawValue()]).toEqual(["1.23_", "123"]);
      },
    },
    {
      id: "createMask.reset.loading",
      says: "throws Solid's NotReadyError while the mask is still loading, and changes and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const answer = Promise.withResolvers<string>();
        const calls: string[] = [];
        const input = placed("input");
        input.value = "12";
        const mask = env.mount(() => {
          const pattern = createMemo(() => answer.promise);
          return env.library.createMask({
            mask: pattern,
            onChangeRaw: (raw) => calls.push(raw),
          });
        });
        mask.ref(input);
        env.flush();
        expect(mask.reset).toThrow(NotReadyError);
        answer.resolve("99");
        await answer.promise;
        env.flush();
        expect([input.value, mask.rawValue(), calls]).toEqual(["12", "12", []]);
      },
    },
    {
      id: "createMask.options.modify",
      says: "takes the mask, the tokens and the slot character that modify gives for the raw value, and the options' own where it gives none",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, seen } = masked(env, {
          mask: "9999 9999",
          modify: (raw) => {
            if (raw.startsWith("34")) return { mask: "9999 99x", tokens: { x: /[a-z]/ } };
            return raw.startsWith("5") ? { slotChar: "." } : undefined;
          },
        });
        await focus();
        const shown = [seen().shown];
        for (const keys of ["34", "56789z", "{Control>}{Backspace}{/Control}5"]) {
          await env.keyboard(keys);
          shown.push(seen().shown);
        }
        expect(shown).toEqual(["____ ____", "34__ ___", "3456 78z", "5... ...."]);
      },
    },
    {
      id: "createMask.options.modify-by-length",
      says: "moves the value and the caret into the mask that modify gives for a longer or a shorter value, and loses no character that the new mask has a slot for, with keys, Backspace, a paste, a fill-in and undo",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, seen, caret, reset } = masked(env, {
          mask: "99-99?9",
          slotChar: null,
          modify: (raw) => {
            if (raw.length > 4) return { mask: "(9)(9)(9)-999" };
            return raw.startsWith("7") ? { mask: "99" } : undefined;
          },
        });
        const now = () => [seen().shown, caret()[0]];
        await focus();
        await env.keyboard("1234");
        const four = now();
        await env.keyboard("5");
        const five = now();
        await env.keyboard("6");
        const six = now();
        await env.keyboard("{Backspace}{Backspace}");
        expect([four, five, six, now()]).toEqual([
          ["12-34", 5],
          ["(1)(2)(3)-45", 12],
          ["(1)(2)(3)-456", 13],
          ["12-34", 5],
        ]);
        input.setSelectionRange(4, 4);
        await env.keyboard("0");
        const between = now();
        await env.keyboard("{Control>}z{/Control}");
        expect([between, now()]).toEqual([
          ["(1)(2)(3)-04", 11],
          ["12-34", 4],
        ]);
        reset();
        pasteInto(input, "123456");
        const pasted = now();
        reset();
        browserWrites(input, "123456", 6);
        const filled = now();
        reset();
        await env.keyboard("78");
        input.setSelectionRange(0, 0);
        await env.keyboard("1");
        expect([pasted, filled, now()]).toEqual([
          ["(1)(2)(3)-456", 13],
          ["(1)(2)(3)-456", 13],
          ["17-8", 1],
        ]);
        const longer = (raw: string) => {
          if (raw.length > 7) return { mask: "(999) 999-9999" };
          return raw.length > 6 ? { mask: "999-9999?9" } : undefined;
        };
        const flips = (raw: string) => (raw.length > 4 ? { mask: "999" } : undefined);
        const written = async (
          options: MaskOptions,
          write: (input: HTMLInputElement) => void,
          keys: string,
        ) => {
          const field = masked(env, { slotChar: null, ...options });
          await field.focus();
          write(field.input);
          const shown = [field.seen().shown, field.caret()[0]];
          await env.keyboard(keys);
          return [...shown, field.seen().raw];
        };
        const phoneMasks = { mask: "999-999?9", modify: longer };
        expect([
          await written(phoneMasks, (field) => pasteInto(field, "5551234567"), "8"),
          await written(phoneMasks, (field) => pasteInto(field, "55512345"), "6"),
          await written(phoneMasks, (field) => browserWrites(field, "5551234567", 10), "8"),
          await written(
            { mask: "99999", modify: flips },
            (field) => pasteInto(field, "123456"),
            "4",
          ),
        ]).toEqual([
          ["(555) 123-4567", 14, "5551234567"],
          ["(555) 123-45", 12, "555123456"],
          ["(555) 123-4567", 14, "5551234567"],
          ["123", 3, "1234"],
        ]);
      },
    },
    {
      id: "createMask.options.latest-callbacks",
      says: "runs the callbacks the options hold when a change comes",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const seen: string[] = [];
        const options: MaskOptions = { mask: "99", onChangeRaw: () => seen.push("first") };
        const input = placed("input");
        env.mount(() => env.library.createMask(options)).ref(input);
        env.flush();
        options.onChangeRaw = () => seen.push("second");
        input.focus();
        await env.keyboard("1");
        expect(seen).toEqual(["second"]);
      },
    },
    {
      id: "createMask.options.callbacks-read-signals",
      says: "a callback or a transform that reads a signal is no dependency of the effect whose callback calls reset or attaches the field",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [unit, setUnit] = createSignal("cm");
        const input = placed("input");
        input.value = "1";
        const calls: string[] = [];
        env.mount(() => {
          const mask = env.library.createMask({
            mask: "99",
            get transform() {
              return unit() === "cm" ? undefined : (char: string) => char;
            },
            get onChangeRaw() {
              const suffix = unit();
              return (raw: string) => calls.push(`${raw} ${suffix} ${unit()}`);
            },
          });
          mask.ref(input);
          createEffect(
            () => undefined,
            () => mask.reset(),
          );
        });
        env.flush();
        setUnit("mm");
        env.flush();
        expect(calls).toEqual([" cm cm"]);
      },
    },
    {
      id: "createMask.ref.moves",
      says: "writes the value into an empty field that takes the ref, leaves the one before, and keeps the value when the same field comes again",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, ref, seen, value } = masked(env, { mask: phone });
        await focus();
        await env.keyboard("123");
        ref(input);
        expect(seen().shown).toBe("(123) ___-____");
        const next = placed("input");
        ref(next);
        env.flush();
        expect([next.value, value()]).toEqual(["(123) ", "(123) "]);
        next.focus();
        await env.keyboard("4");
        expect(next.value).toBe("(123) 4__-____");
      },
    },
    {
      id: "createMask.ref.returns",
      says: "keeps the value when the ref goes from a focused field to another and back, with empty slots that a slot takes",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, ref, seen } = masked(env, { mask: "999", slotChar: "0" });
        await focus();
        await env.keyboard("1");
        expect(seen().shown).toBe("100");
        ref(placed("input"));
        env.flush();
        ref(input);
        expect(seen()).toEqual({ shown: "100", raw: "1", complete: false });
      },
    },
    {
      id: "createMask.lifecycle.dispose",
      says: "leaves the field to the browser once its owner is disposed, and reset does nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { input, focus, reset, calls } = masked(env, { mask: "99" });
        await focus();
        env.unmount();
        input.value = "";
        await env.keyboard("ab");
        reset();
        expect([input.value, calls]).toEqual(["ab", []]);
      },
    },
    {
      id: "createMask.lifecycle.leaves",
      says: "while a Show takes the field away, in every cleanup of the component, a key, a paste, an input, a blur and reset change and call nothing and read no option that goes with it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [setup, setSetup] = createSignal<Setup | null>({ mask: "99" });
        const calls: string[] = [];
        const page = { cleanups: 0 };
        const input = document.createElement("input");
        const Field = (props: Setup) => {
          const later: { leave?: () => void } = {};
          const leavesInACleanup = () => {
            onCleanup(() => later.leave?.());
            createEffect(
              () => undefined,
              () => () => later.leave?.(),
            );
          };
          leavesInACleanup();
          const { ref, reset } = env.library.createMask({
            mask: () => props.mask,
            autoClear: () => props.mask !== "",
            get transform() {
              return props.mask === "" ? undefined : (char: string) => char;
            },
            onChangeRaw: (raw) => calls.push(`change ${raw}`),
            onComplete: (shown) => calls.push(`complete ${shown}`),
          });
          later.leave = () => {
            page.cleanups += 1;
            pasteInto(input, "2");
            browserWrites(input, "12", 2);
            input.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
            input.blur();
            reset();
          };
          leavesInACleanup();
          ref(input);
          return input;
        };
        const host = placed("div");
        const failed = env.record(window, "error");
        env.mount(() =>
          onCleanup(
            rendered(
              () =>
                createComponent(ShowSetup, {
                  get when() {
                    return setup();
                  },
                  children: (item: Accessor<Setup>) =>
                    createComponent(Field, {
                      get mask() {
                        return item().mask;
                      },
                    }),
                }),
              host,
            ),
          ),
        );
        env.flush();
        input.focus();
        await env.keyboard("1");
        setSetup(null);
        env.flush();
        expect([page.cleanups, input.isConnected, failed, calls]).toEqual([
          4,
          false,
          [],
          ["change 1"],
        ]);
      },
    },
    {
      id: "createMask.lifecycle.leaves-focused",
      says: "a focused field that a Show takes away calls nothing, with autoClear too",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [shown, setShown] = createSignal(true);
        const input = document.createElement("input");
        const calls: string[] = [];
        const host = placed("div");
        const Field = () => {
          const mask = env.library.createMask({
            mask: "99",
            autoClear: true,
            onChangeRaw: (raw) => calls.push(raw),
          });
          mask.ref(input);
          return input;
        };
        env.mount(() =>
          onCleanup(
            rendered(
              () =>
                createComponent(Show<boolean>, {
                  get when() {
                    return shown();
                  },
                  get children() {
                    return createComponent(Field, {});
                  },
                }),
              host,
            ),
          ),
        );
        env.flush();
        input.focus();
        await env.keyboard("1");
        setShown(false);
        env.flush();
        await lateWindowEventsPass();
        expect([input.isConnected, calls]).toEqual([false, ["1"]]);
      },
    },
    {
      id: "createMask.lifecycle.disposed-in-a-callback",
      says: "an onChangeRaw that disposes its owner leaves onComplete uncalled",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { focus, calls } = masked(env, {
          mask: "9",
          onChangeRaw: (raw) => {
            calls.push(`change ${raw}`);
            env.unmount();
          },
        });
        await focus();
        await env.keyboard("1");
        expect(calls).toEqual(["change 1"]);
      },
    },
    {
      id: "createMask.server.values",
      says: "gives an empty value on the server, or the empty slots with alwaysShowMask, and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const plain = env.library.createMask({ mask: phone });
          const always = env.library.createMask({ mask: "99/99", alwaysShowMask: true });
          see(plain.value(), plain.rawValue(), plain.isComplete(), always.value());
        });
        expect([touched, seen]).toEqual([[], ["", "", false, "__/__"]]);
      },
    },
    {
      id: "createMask.format.writes",
      says: "formatMask writes a raw value into the mask up to the first empty slot, cuts what does not fit, and gives nothing for nothing, or the empty slots with alwaysShowMask",
      status: "holds",
      env: "server",
      check: ({ library: { formatMask } }) => {
        expect([
          formatMask("1234567890", { mask: phone }),
          formatMask("123", { mask: phone }),
          formatMask("", { mask: "999-999" }),
          formatMask("12345", { mask: "999" }),
          formatMask("12252023", { mask: "99/99/9999" }),
          formatMask("123456789", { mask: "999-99-9999" }),
          formatMask("", { mask: "999-999", alwaysShowMask: true }),
        ]).toEqual(["(123) 456-7890", "(123) ", "", "123", "12/25/2023", "123-45-6789", "___-___"]);
      },
    },
    {
      id: "createMask.format.leaves-out",
      says: "formatMask puts a character, after transform has changed it, into the next slot that takes it, shows the slots that it passed over empty, and leaves out one that no slot takes",
      status: "holds",
      env: "server",
      check: ({ library: { formatMask } }) => {
        const transform = (char: string) => char.toUpperCase();
        expect([
          formatMask("1a2b3", { mask: "999" }),
          formatMask("abc", { mask: "AAA", transform }),
          formatMask("123", { mask: "AAA", transform }),
          formatMask("7", { mask: "aa-99" }),
          formatMask("7", { mask: "aa-99", slotChar: null }),
        ]).toEqual(["123", "ABC", "", "__-7", "  -7"]);
      },
    },
    {
      id: "createMask.format.tokens",
      says: "a mask string takes 9 for a digit, a for a letter, A for an uppercase one, * for either and # for a digit or a sign, its own tokens, and \\ before a literal",
      status: "holds",
      env: "server",
      check: ({ library: { formatMask } }) => {
        expect([
          formatMask("AB", { mask: "aa-aa" }),
          formatMask("AB", { mask: "AA" }),
          formatMask("ab", { mask: "AA" }),
          formatMask("a1B2", { mask: "****" }),
          formatMask("+123", { mask: "####" }),
          formatMask("ff00aa", { mask: "hh:hh:hh", tokens: { h: /[0-9a-fA-F]/ } }),
          formatMask("99123", { mask: "\\A99-999" }),
          formatMask("1", { mask: "9\\" }),
        ]).toEqual(["AB-", "AB", "", "a1B2", "+123", "ff:00:aa", "A99-123", "1\\"]);
      },
    },
    {
      id: "createMask.format.list",
      says: "a mask list takes a regular expression for a slot, one with the g flag too, and a string of any length for literals",
      status: "holds",
      env: "server",
      check: ({ library: { formatMask, unformatMask } }) => {
        const mask = ["+44 (", /[1-9]/g, /\d/g, /\d/g, ")"];
        expect([
          formatMask("123", { mask: ["(", /[1-9]/, /\d/, /\d/, ")"] }),
          formatMask("0123", { mask }),
          unformatMask("+44 (123)", { mask }),
        ]).toEqual(["(123)", "+44 (_01)", "123"]);
      },
    },
    {
      id: "createMask.unformat.reads",
      says: "unformatMask gives the characters in the slots of a masked value, whole, partial or empty",
      status: "holds",
      env: "server",
      check: ({ library: { unformatMask } }) => {
        expect([
          unformatMask("(123) 456-7890", { mask: phone }),
          unformatMask("12/25/2023", { mask: "99/99/9999" }),
          unformatMask("", { mask: "999-999" }),
          unformatMask("(12", { mask: phone }),
        ]).toEqual(["1234567890", "12252023", "", "12"]);
      },
    },
    {
      id: "createMask.unformat.modify",
      says: "unformatMask and isMaskComplete take the mask that modify gives for the raw value in the text",
      status: "holds",
      env: "server",
      check: ({ library: { formatMask, unformatMask, isMaskComplete } }) => {
        const options = {
          mask: "9999 9999 9999 9999",
          modify: (raw: string) =>
            raw.startsWith("34") ? { mask: "9999 999999 99999" } : undefined,
        };
        const card = formatMask("341234567890123", options);
        expect([card, unformatMask(card, options), isMaskComplete(card, options)]).toEqual([
          "3412 345678 90123",
          "341234567890123",
          true,
        ]);
        const byLength = {
          mask: "999-999?9",
          modify: (raw: string) => {
            if (raw.length > 7) return { mask: "(999) 999-9999" };
            return raw.length > 6 ? { mask: "999-9999?9" } : undefined;
          },
        };
        expect([
          unformatMask("(555) 123-4567", byLength),
          isMaskComplete("(555) 123-4567", byLength),
        ]).toEqual(["5551234567", true]);
      },
    },
    {
      id: "createMask.complete.tells",
      says: "isMaskComplete tells whether every slot that is not optional holds a character it takes",
      status: "holds",
      env: "server",
      check: ({ library: { isMaskComplete } }) => {
        expect([
          isMaskComplete("(123) 456-7890", { mask: phone }),
          isMaskComplete("12/25/2023", { mask: "99/99/9999" }),
          isMaskComplete("(123) 456-7890", { mask: `${phone}? x9999` }),
          isMaskComplete("(123) 456-", { mask: phone }),
          isMaskComplete("", { mask: "999" }),
          isMaskComplete("1_3", { mask: "999" }),
        ]).toEqual([true, true, true, false, false, false]);
      },
    },
    {
      id: "createMask.pattern.source",
      says: "generatePattern gives a source for the pattern attribute, with a group for each slot in full and none in full-inexact, literals escaped and optional slots optional",
      status: "holds",
      env: "server",
      check: ({ library: { generatePattern } }) => {
        expect([
          generatePattern("full", { mask: "(99)?9" }),
          generatePattern("full-inexact", { mask: "99" }),
          generatePattern("full-inexact", { mask: "9.?9" }),
        ]).toEqual(["\\(([0-9])([0-9])\\)([0-9])?", "[0-9][0-9]", "[0-9]\\.(?:[0-9])?"]);
        for (const mode of ["full", "full-inexact"] as const) {
          const signed = new RegExp(`^(?:${generatePattern(mode, { mask: "#999" })})$`, "v");
          const either = new RegExp(`^(?:${generatePattern(mode, { mask: [/a|b/, "-"] })})$`, "v");
          expect([
            ["-123", "+123", "1234", "a123"].map((text) => signed.test(text)),
            ["a-", "b-", "a"].map((text) => either.test(text)),
          ]).toEqual([
            [true, true, true, false],
            [true, true, false],
          ]);
        }
      },
    },
    {
      id: "createMask.pattern.optional-literals",
      says: "generatePattern lets the text end before a literal after ? and before each slot behind it, and wants the literal once a character follows",
      status: "holds",
      env: "server",
      check: ({ library: { formatMask, generatePattern } }) => {
        const mask = "99?-9 .9";
        expect([
          generatePattern("full", { mask }),
          generatePattern("full-inexact", { mask }),
        ]).toEqual([
          "([0-9])([0-9])(?:-([0-9])?(?: \\.([0-9])?)?)?",
          "[0-9][0-9](?:-(?:[0-9])?(?: \\.(?:[0-9])?)?)?",
        ]);
        for (const mode of ["full", "full-inexact"] as const) {
          const whole = new RegExp(`^(?:${generatePattern(mode, { mask })})$`, "v");
          const texts = ["12", formatMask("12", { mask }), "12-3", "12-3 .4", "123", "12-34", "1"];
          expect(texts.map((text) => whole.test(text))).toEqual([
            true,
            true,
            true,
            true,
            false,
            false,
            false,
          ]);
        }
      },
    },
  ],
};
