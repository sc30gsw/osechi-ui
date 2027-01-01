import { createComponent, render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { portalHost } from "#/tests/portal-host.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { booleanIn, stringIn } from "../../../scripts/formal/tla-value.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/close-guard/CloseGuard.tla.ts");
const where = "the close guard replay";

type Question = { readonly guard: string; readonly answer: (allows: boolean) => void };

const layerOf = {
  createModalCloseGuard: library.Modal,
  createDrawerCloseGuard: library.Drawer,
} as const;

function guardedLayer(create: keyof typeof layerOf) {
  const [opened, setOpened] = createSignal(true);
  const questions: Question[] = [];
  const heard = { onClose: 0 };
  const host = portalHost();
  const guardNamed = (guard: string) => () =>
    new Promise<boolean>((answer) => questions.push({ guard, answer }));
  const [round, setRound] = createSignal(1);
  const Guards = () => {
    library[create](guardNamed("first"));
    library[create](guardNamed("second"));
    return "Guards";
  };
  const Body = () => {
    const requestClose = library[create]();
    return (
      <>
        <library.Button onClick={() => requestClose()}>Done</library.Button>
        <Show when={round()} keyed>
          <Guards />
        </Show>
      </>
    );
  };
  const dispose = render(
    () =>
      createComponent(layerOf[create], {
        get opened() {
          return opened();
        },
        onClose: () => {
          heard.onClose++;
        },
        label: "Editor",
        keepMounted: true,
        transitionProps: { duration: 0 },
        get children() {
          return createComponent(Body, {});
        },
      }),
    host,
  );
  flush();
  const done = [...document.querySelectorAll("button")].find(
    ({ textContent }) => textContent === "Done",
  );
  if (done === undefined) throw new Error("the layer shows no button named Done.");
  const isOpen = (next: boolean) => {
    setOpened(next);
    flush();
  };
  const answer = (which: Question | undefined, allows: boolean) => {
    if (which === undefined) throw new Error("no guard waits for an answer.");
    questions.splice(questions.indexOf(which), 1);
    which.answer(allows);
  };
  const steps: Readonly<Record<string, () => void>> = {
    askToClose: () => done.click(),
    guardAllows: () => answer(questions.at(-1), true),
    guardRefuses: () => answer(questions.at(-1), false),
    forgottenGuardAllows: () => answer(questions[0], true),
    forgottenGuardRefuses: () => answer(questions[0], false),
    askedGuardLeaves: () => {
      setRound((last) => last + 1);
      flush();
    },
    appCloses: () => {
      isOpen(false);
      done.click();
    },
    appOpens: () => isOpen(true),
  };
  return {
    take: async (label: string) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the layer takes no step ${label}.`);
      heard.onClose = 0;
      step();
      await new Promise((settled) => setTimeout(settled));
      return { told: heard.onClose, waiting: questions.map(({ guard }) => guard) };
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test.for(["createModalCloseGuard", "createDrawerCloseGuard"] as const)(
  "every step of the close guard model asks the guards that %s adds in turn and calls onClose exactly when the last one allows it",
  { tags: ["rule:restated-model-close-guard-tied"] },
  async (create) => {
    const [start] = graph.initial;
    if (start === undefined) throw new Error("the model has no start.");
    using layer = guardedLayer(create);
    await takeEveryStep(graph, start, async ({ label, to }) => {
      const vars = varsOf(graph, to);
      const waiting = [stringIn(vars.forgotten, where), stringIn(vars.turn, where)];
      expect(await layer.take(label), label).toEqual({
        told: booleanIn(vars.told, where) ? 1 : 0,
        waiting: waiting.filter((guard) => guard !== "none"),
      });
    });
  },
);
