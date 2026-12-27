import { Button, createStepper, Group, Stepper } from "@osechi/core";
import { createSignal, For, onCleanup } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { stepperNames } from "#/src/sections/stepper-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  stepperNames.vertical,
  "Label below",
  "Icon on the right",
  "Large",
  "Square",
  stepperNames.yellow,
  "White tick",
  "Big icons",
  "Wide padding",
  "Own icons",
  "One line",
  "Previous only",
  "Keep content",
  "Extra step",
  "Right to left",
] as const;

const stepToggles = [
  "Busy",
  "Own number",
  "Own colour",
  "Own size",
  "Own side",
  "Own line",
  "No icon",
  "Own step icons",
  "Marked done",
  "Closed",
  "Always open",
] as const;

type Toggle = (typeof toggles)[number];
type StepToggle = (typeof stepToggles)[number];

function Card(props: { readonly disposed: () => void }) {
  onCleanup(() => props.disposed());
  return <input aria-label="Card number" />;
}

function CheckoutStepper() {
  const { has, flip } = createToggles<Toggle>([]);
  const step = createToggles<StepToggle>([]);
  const [heard, setHeard] = createSignal("nothing");
  const [removed, setRemoved] = createSignal(0);
  const checkout = createStepper();
  const given = (on: boolean, glyph: string) => (on ? glyph : undefined);
  return (
    <>
      <Stepper
        ref={refOf("Stepper")}
        data-testid="checkout"
        dir={has("Right to left") ? "rtl" : "ltr"}
        controller={checkout}
        onStepClick={(index) => setHeard(`step ${index + 1}`)}
        orientation={has(stepperNames.vertical) ? "vertical" : "horizontal"}
        labelPosition={has("Label below") ? "bottom" : "right"}
        iconPosition={has("Icon on the right") ? "right" : "left"}
        size={has("Large") ? "xl" : undefined}
        radius={has("Square") ? 0 : undefined}
        color={has(stepperNames.yellow) ? "yellow" : undefined}
        autoContrast={!has("White tick")}
        iconSize={has("Big icons") ? 56 : undefined}
        contentPadding={has("Wide padding") ? 60 : undefined}
        icon={given(has("Own icons"), "○")}
        progressIcon={given(has("Own icons"), "◐")}
        completedIcon={given(has("Own icons"), "●")}
        wrap={!has("One line")}
        allowNextStepsSelect={!has("Previous only")}
        keepMounted={has("Keep content")}
      >
        <Stepper.Step label={stepperNames.account} description="Create it">
          Choose a name and a password.
        </Stepper.Step>
        <For each={has("Extra step") ? ["Gift"] : []}>
          {(name) => (
            <Stepper.Step label={name} description="Wrap it">
              Choose the paper.
            </Stepper.Step>
          )}
        </For>
        <Stepper.Step
          ref={refOf("StepperStep")}
          label="Payment"
          description="Pay by card"
          loading={step.has("Busy")}
          step={step.has("Own number") ? 8 : undefined}
          color={step.has("Own colour") ? "red" : undefined}
          iconSize={step.has("Own size") ? 28 : undefined}
          iconPosition={step.has("Own side") ? "right" : undefined}
          orientation={step.has("Own line") ? "horizontal" : undefined}
          withIcon={!step.has("No icon")}
          icon={given(step.has("Own step icons"), "□")}
          progressIcon={given(step.has("Own step icons"), "◧")}
          completedIcon={given(step.has("Own step icons"), "■")}
          state={step.has("Marked done") ? "stepCompleted" : undefined}
          allowStepClick={step.has("Closed") ? false : undefined}
          allowStepSelect={step.has("Always open") ? true : undefined}
        >
          <Card disposed={() => setRemoved((times) => times + 1)} />
        </Stepper.Step>
        <Stepper.Step label="Review" description="Read it again">
          Is everything right?
        </Stepper.Step>
        <Stepper.Completed>Your order is on its way.</Stepper.Completed>
      </Stepper>
      <Group>
        <Button onClick={checkout.previous} disabled={checkout.isFirst()}>
          Back
        </Button>
        <Button onClick={checkout.next}>{checkout.isLast() ? "Order" : "Next"}</Button>
        <Button onClick={checkout.first}>Start again</Button>
        <Button onClick={checkout.last}>To the last</Button>
        <Button onClick={checkout.complete}>Skip to the end</Button>
        <Button onClick={() => checkout.setActive(1)}>To step 2</Button>
      </Group>
      <p>
        {checkout.isCompleted(0) ? "Account is done" : "Account is open"}, {checkout.getStepCount()}{" "}
        steps, heard {heard()}, card removed {removed()} times
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <ToggleButtons names={stepToggles} has={step.has} flip={step.flip} />
    </>
  );
}

function AskingStepper() {
  const [parcel, setParcel] = createSignal(1);
  const [asked, setAsked] = createSignal("nothing");
  const { has, flip } = createToggles<"Refuse">([]);
  return (
    <>
      <Stepper
        data-testid="parcel"
        active={parcel()}
        onActiveChange={(next) => {
          setAsked(`step ${next + 1}`);
          if (!has("Refuse")) setParcel(next);
        }}
        size="sm"
      >
        <Stepper.Step label="Packed" />
        <Stepper.Step label="Sent" />
        <Stepper.Step label="Delivered" />
      </Stepper>
      <p>Asked for {asked()}</p>
      <ToggleButtons names={["Refuse"]} has={has} flip={flip} />
      <Stepper data-testid="shown" active={1} size="sm">
        <Stepper.Step label="Shown" />
        <Stepper.Step label="Only" />
      </Stepper>
      <Stepper data-testid="own" defaultActive={1} size="sm">
        <Stepper.Step label={stepperNames.one}>The first page.</Stepper.Step>
        <Stepper.Step label="Two">The second page.</Stepper.Step>
      </Stepper>
    </>
  );
}

export function StepperSection() {
  return (
    <section id="stepper" aria-label="Stepper">
      <h2>Stepper</h2>
      <CheckoutStepper />
      <AskingStepper />
    </section>
  );
}

placeOnPage(StepperSection, 49);
