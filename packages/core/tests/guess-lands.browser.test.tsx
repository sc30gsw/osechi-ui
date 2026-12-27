import { type JSX, render } from "@solidjs/web";
import { action, createMemo, createOptimistic, createSignal, flush, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Image, Portal, UnstyledButton } = (await import("#/dist/index.js")) as typeof Library;

const views: Record<string, (read: () => string) => JSX.Element> = {
  Image: (read) => <Image alt="A tea house" id="landed" src={`#${read()}`} />,
  UnstyledButton: (read) => <UnstyledButton id="landed" type={read() as "button"} />,
  Portal: (read) => (
    <Portal reuseTargetNode={read() === ""}>
      <p id="landed">Tea</p>
    </Portal>
  ),
};

test.each(Object.entries(views))(
  "%s that reads a guess and a value still on its first load lets the guess land, then shows",
  async (_, view) => {
    const [saved, setSaved] = createSignal(false);
    const answer = Promise.withResolvers<string>();
    const save = Promise.withResolvers<void>();
    const host = document.createElement("div");
    document.body.append(host);
    const app: { setGuess?: (value: boolean) => void } = {};
    const dispose = render(() => {
      const [guess, setGuess] = createOptimistic(() => saved());
      const loaded = createMemo(() => answer.promise);
      app.setGuess = setGuess;
      return (
        <Loading fallback="Loading">{view(() => (guess() ? loaded() : `${loaded()}`))}</Loading>
      );
    }, host);
    flush();
    const saving = action(function* () {
      app.setGuess?.(true);
      yield save.promise;
      setSaved(true);
    })();
    flush();
    save.resolve();
    await saving;
    flush();
    expect(saved()).toBe(true);
    answer.resolve("submit");
    await expect.poll(() => document.querySelector("#landed")).not.toBeNull();
    dispose();
    host.remove();
  },
);
