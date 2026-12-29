import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { createForm } from "../../form/src/index.ts";

const { createTheme, IconButton, OsechiProvider, PasswordInput } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return {
    host,
    input: () => host.querySelector("input") as HTMLInputElement,
    toggle: () => host.querySelector('button[aria-pressed="true"], button') as HTMLButtonElement,
  };
}

test("a press of the toggle keeps the text, the focus and the caret, so that typing goes on where it was", async () => {
  const { input, toggle } = mounted(() => <PasswordInput label="Password" />);
  await userEvent.click(input());
  await userEvent.keyboard("secret");
  input().setSelectionRange(2, 4);
  for (const type of ["text", "password"]) {
    await userEvent.click(toggle());
    await new Promise(requestAnimationFrame);
    expect(input().type).toBe(type);
    expect(document.activeElement, `focus, ${type}`).toBe(input());
    expect([input().selectionStart, input().selectionEnd], `caret, ${type}`).toEqual([2, 4]);
  }
  await userEvent.keyboard("X");
  expect(input().value).toBe("seXet");
});

test("Tab reaches the toggle after the field, and Space and Enter press it and leave the focus there", async () => {
  const { input, toggle } = mounted(() => <PasswordInput label="Password" />);
  input().focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(toggle());
  await userEvent.keyboard(" ");
  expect(input().type, "Space").toBe("text");
  await userEvent.keyboard("{Enter}");
  expect(input().type, "Enter").toBe("password");
  expect(document.activeElement).toBe(toggle());
});

test("a PasswordInput takes the props of a form's field, and its toggle sends no form", async () => {
  const sent: unknown[] = [];
  const { input, toggle } = mounted(() => {
    const form = createForm({ initialValues: { password: "first" } });
    return (
      <form onSubmit={form.onSubmit((values) => sent.push(values.password))}>
        <PasswordInput label="Password" {...form.getInputProps("password")} />
      </form>
    );
  });
  await expect.poll(() => input().value).toBe("first");
  await userEvent.click(toggle());
  expect(sent, "a press of the toggle").toEqual([]);
  await userEvent.fill(input(), "second");
  await userEvent.click(input());
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => sent).toEqual(["second"]);
});

test("while the app's visible loads, a second press asks for the opposite of the first, and what the app takes stays", async () => {
  const asked: boolean[] = [];
  const answers: (() => void)[] = [];
  const { input, toggle } = mounted(() => {
    const [held, setHeld] = createSignal(false);
    const visible = createMemo(async () => {
      const next = held();
      const answer = Promise.withResolvers<void>();
      answers.push(answer.resolve);
      await answer.promise;
      return next;
    });
    return (
      <Loading>
        <PasswordInput
          label="Password"
          visible={visible()}
          onVisibilityChange={(next) => {
            asked.push(next);
            setHeld(next);
          }}
        />
      </Loading>
    );
  });
  answers[0]?.();
  await expect.poll(() => input()?.type).toBe("password");
  await userEvent.click(toggle());
  await userEvent.click(toggle());
  await userEvent.click(toggle());
  expect(asked, "each press").toEqual([true, false, true]);
  for (const answer of answers) answer();
  await expect.poll(() => input().type).toBe("text");
});

test("a press asks for the opposite of what shows after the app refused a press, and after it hid the password again and loads", async () => {
  const asked: boolean[] = [];
  let app = { hide: () => {}, load: () => {}, answer: () => {} };
  let takes = false;
  const { input, toggle } = mounted(() => {
    const [held, setHeld] = createSignal(false);
    const [round, setRound] = createSignal(0);
    const visible = createMemo(async () => {
      const next = held();
      if (round() > 0) {
        const { promise, resolve } = Promise.withResolvers<void>();
        app.answer = resolve;
        await promise;
      }
      return next;
    });
    app = { ...app, hide: () => setHeld(false), load: () => setRound(1) };
    return (
      <Loading>
        <PasswordInput
          label="Password"
          visible={visible()}
          onVisibilityChange={(next) => {
            asked.push(next);
            if (takes) setHeld(next);
          }}
        />
      </Loading>
    );
  });
  await expect.poll(() => input()?.type).toBe("password");
  await userEvent.click(toggle());
  await userEvent.click(toggle());
  expect(asked, "refused twice").toEqual([true, true]);
  takes = true;
  await userEvent.click(toggle());
  await expect.poll(() => input().type).toBe("text");
  app.hide();
  await expect.poll(() => input().type).toBe("password");
  app.load();
  await userEvent.click(toggle());
  expect(asked.at(-1), "while it loads again").toBe(true);
  app.answer();
  await expect.poll(() => input().type).toBe("text");
});

test("a press that takes the field off the page raises no error", async () => {
  const { host, toggle } = mounted(() => {
    const [asks, setAsks] = createSignal(true);
    return (
      <Show when={asks()}>
        <PasswordInput label="Password" onVisibilityChange={() => setAsks(false)} />
      </Show>
    );
  });
  await userEvent.click(toggle());
  await expect.poll(() => host.querySelector("input")).toBeNull();
});

test("a prop of the toggle given as undefined keeps the toggle's own value", () => {
  const { host } = mounted(() => (
    <PasswordInput
      label="Password"
      disabled
      visibilityToggleFocusable={false}
      visibilityToggleButtonProps={{
        "aria-label": undefined,
        disabled: undefined,
        size: undefined,
        tabindex: undefined,
      }}
    />
  ));
  const toggle = host.querySelector("button");
  expect(toggle?.getAttribute("aria-label")).toBe("Toggle password visibility");
  expect(toggle?.tabIndex).toBe(-1);
  expect(toggle?.disabled).toBe(true);
});

const themedButton: keyof typeof Library = "IconButton";

test("a theme's size for IconButton leaves the toggle as wide as its field asks", () => {
  const { toggle } = mounted(() => (
    <OsechiProvider
      theme={createTheme({
        components: Object({
          [themedButton]: IconButton.extend({ defaultProps: { size: "xl" } }),
        }),
      })}
    >
      <PasswordInput label="Password" />
    </OsechiProvider>
  ));
  expect(toggle().getBoundingClientRect().width).toBe(26);
});
