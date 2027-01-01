import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, For, Show, untrack } from "solid-js";
import type { StepperController } from "#/src/create-stepper.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { showsContent, type StepperSteps } from "#/src/stepper-states.ts";
import { isCompleted, placeOf } from "#/src/stepper-places.ts";

const isWhiteSpace = (child: unknown) => typeof child === "string" && child.trim() === "";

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
  const drawn = createMemo(() =>
    given.toArray().filter((child) => rendersSomething(child) && !isWhiteSpace(child)),
  );
  const inTheList = createMemo(() => drawn().filter((child) => !isCompleted(child)));
  const completed = createMemo(() => drawn().find(isCompleted));
  const steps = (): StepperSteps => ({
    count: inTheList().length,
    withCompleted: Boolean(completed()),
  });
  const isLast = (index: number) => index === inTheList().length - 1;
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
        <For each={inTheList()}>
          {(step, index) => {
            const separator = props.part("separator");
            return (
              <>
                <div role="listitem">
                  {placeOf(step)?.draw?.({ index, isLast: () => isLast(index()) }) ?? step}
                </div>
                <Show when={props.horizontal && !isLast(index())}>
                  <div
                    {...separator}
                    data-label-position={props.labelPosition}
                    data-orientation="horizontal"
                    data-active={index() < props.controller.active() ? "" : undefined}
                    aria-hidden="true"
                  />
                </Show>
              </>
            );
          }}
        </For>
      </div>
      <For each={inTheList()}>{(step, index) => placeOf(step)?.drawContent(contentOf(index))}</For>
      <Show when={completed()} keyed>
        {(last) => placeOf(last)?.drawContent(contentOf(() => "completed"))}
      </Show>
    </>
  );
}
