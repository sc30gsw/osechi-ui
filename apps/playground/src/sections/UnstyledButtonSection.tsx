import { UnstyledButton } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  unstyledButtonCasesId,
  unstyledButtonSetups,
  type UnstyledButtonSetup,
} from "#/src/sections/unstyled-button-setups.ts";

function CustomRoot(props: JSX.HTMLAttributes<HTMLElement>) {
  return <section {...props} />;
}

const renderRoots = {
  a: (root: JSX.HTMLAttributes<HTMLAnchorElement>) => <a {...root} />,
  button: (root: JSX.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...root} />,
};

const SetupRoot = UnstyledButton as Component<Record<string, unknown>>;

function SetupCase(props: { setup: UnstyledButtonSetup }) {
  const kind = props.setup.component;
  const rendered = props.setup.renderRoot;
  return (
    <SetupRoot
      {...props.setup.attributes}
      component={kind === "custom" ? CustomRoot : kind}
      renderRoot={rendered === undefined ? undefined : renderRoots[rendered]}
    >
      Case
    </SetupRoot>
  );
}

export function UnstyledButtonSection() {
  const [clicks, setClicks] = createSignal(0);
  return (
    <section id="unstyled-button" aria-label="UnstyledButton">
      <h2>UnstyledButton</h2>
      <UnstyledButton
        ref={refOf("UnstyledButton")}
        data-testid="unstyled-button-default"
        onClick={() => setClicks((count) => count + 1)}
      >
        Reset action ({clicks()})
      </UnstyledButton>
      <UnstyledButton component="a" href="#unstyled-button" data-testid="unstyled-button-link">
        Unstyled link
      </UnstyledButton>
      <div id={unstyledButtonCasesId} hidden>
        <For each={unstyledButtonSetups}>{(setup) => <SetupCase setup={setup} />}</For>
      </div>
    </section>
  );
}
