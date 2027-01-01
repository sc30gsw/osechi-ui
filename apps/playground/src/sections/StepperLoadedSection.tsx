import { Stepper } from "@osechi/core";
import { createMemo, createSignal, For, Loading, Show } from "solid-js";
import { loadedSteppers } from "#/src/sections/stepper-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const loadMilliseconds = 60;

function createLoaded<T>(value: T) {
  return createMemo(
    () => new Promise<T>((loaded) => setTimeout(() => loaded(value), loadMilliseconds)),
  );
}

function EachStep() {
  const names = createLoaded(["Cart", "Address", "Payment"]);
  return (
    <Stepper data-testid={loadedSteppers.eachStep} size="sm">
      <For each={names()}>
        {(name) => <Stepper.Step label={name}>{`Content of ${name}`}</Stepper.Step>}
      </For>
    </Stepper>
  );
}

function OneStep() {
  const gifts = createLoaded(["Ribbon"]);
  return (
    <Stepper data-testid={loadedSteppers.oneStep} size="sm">
      <Stepper.Step label="Cart">Content of Cart</Stepper.Step>
      <Show when={gifts().length}>
        <Stepper.Step label="Gift">Content of Gift</Stepper.Step>
      </Show>
      <Stepper.Step label="Payment">Content of Payment</Stepper.Step>
    </Stepper>
  );
}

function ActiveStep() {
  const reached = createLoaded(1);
  const [own, setOwn] = createSignal<number>();
  return (
    <Stepper
      data-testid={loadedSteppers.activeStep}
      size="sm"
      active={own() ?? reached()}
      onActiveChange={(next) => setOwn(next)}
    >
      <Stepper.Step label="Cart">Content of Cart</Stepper.Step>
      <Stepper.Step label="Address">Content of Address</Stepper.Step>
      <Stepper.Step label="Payment">Content of Payment</Stepper.Step>
    </Stepper>
  );
}

function StepProps() {
  const order = createLoaded({ pays: true, name: "Payment" });
  return (
    <Stepper data-testid={loadedSteppers.stepProps} size="sm">
      <Stepper.Step label="Cart">Content of Cart</Stepper.Step>
      <Stepper.Step label="Address">Content of Address</Stepper.Step>
      <Stepper.Step label={order().name} allowStepClick={order().pays}>
        Content of Payment
      </Stepper.Step>
    </Stepper>
  );
}

export function StepperLoadedSection() {
  return (
    <section id="stepper-loaded" aria-label="Stepper of loaded data">
      <h2>Stepper of loaded data</h2>
      <For each={[EachStep, OneStep, ActiveStep, StepProps]}>
        {(Loaded) => (
          <Loading fallback={<p>Loading the steps</p>}>
            <Loaded />
          </Loading>
        )}
      </For>
    </section>
  );
}

placeOnPage(StepperLoadedSection, 49.5);
