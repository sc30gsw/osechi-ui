import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, For, Show, untrack } from "solid-js";
import type { StepperController } from "#/src/create-stepper.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { showsContent, type StepperSteps } from "#/src/stepper-states.ts";
import { createPlaces } from "#/src/stepper-places.ts";

type Part = {
  readonly class: JSX.ClassValue;
  readonly style: JSX.CSSProperties | string | undefined;
};

type StepperContentProps = {
  readonly part: Part;
  readonly keepMounted: boolean;
  readonly shown: boolean;
  readonly children?: JSX.Element;
};

function StepperContent(props: StepperContentProps): JSX.Element {
  const content = children(() => props.children);
  return (
    <Show when={props.keepMounted || rendersSomething(content())}>
      <div {...props.part} hidden={!props.shown}>
        {content()}
      </div>
    </Show>
  );
}

export function StepperStepsAndContent(props: {
  readonly controller: StepperController;
  readonly horizontal: boolean;
  readonly keepMounted: boolean;
  readonly labelPosition: string | undefined;
  readonly part: (name: "steps" | "separator" | "content") => Part;
  readonly children?: JSX.Element;
}): JSX.Element {
  const given = children(() => props.children);
  const places = createMemo(createPlaces(given.toArray));
  const steps = (): StepperSteps => ({
    count: places().steps.length,
    withCompleted: places().completed !== undefined,
  });
  const isLast = (index: number) => index === places().steps.length - 1;
  createEffect(
    () => ({ controller: props.controller, ...steps() }),
    ({ controller, count, withCompleted }) => controller.registerSteps(count, withCompleted),
  );
  const contentOf = (place: () => number | "completed") => (content: () => JSX.Element) => {
    const shown = createMemo(() => showsContent(place(), props.controller.active(), steps()));
    return (
      <Show when={props.keepMounted || shown()}>
        <StepperContent
          part={untrack(() => props.part("content"))}
          keepMounted={props.keepMounted}
          shown={shown()}
        >
          {content()}
        </StepperContent>
      </Show>
    );
  };
  return (
    <>
      <div {...props.part("steps")} role="list">
        <For each={places().steps}>
          {(step, index) => (
            <>
              <div role="listitem">{step.draw({ index, isLast: () => isLast(index()) })}</div>
              <Show when={props.horizontal && !isLast(index())}>
                <div
                  {...props.part("separator")}
                  data-label-position={props.labelPosition}
                  data-orientation="horizontal"
                  data-active={index() < props.controller.active() ? "" : undefined}
                  aria-hidden="true"
                />
              </Show>
            </>
          )}
        </For>
      </div>
      <For each={places().steps}>{(step, index) => step.drawContent(contentOf(index))}</For>
      <Show when={places().completed} keyed>
        {(completed) => completed.drawContent(contentOf(() => "completed"))}
      </Show>
    </>
  );
}
