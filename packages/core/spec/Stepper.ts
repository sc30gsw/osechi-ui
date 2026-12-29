import { expect, vi } from "vite-plus/test";
import {
  backgroundOf,
  computed,
  computedAs,
  fixture,
  testColours,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  AnyNode,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "children",
    "onStepClick",
    "controller",
    "active",
    "defaultActive",
    "onActiveChange",
    "icon",
    "completedIcon",
    "progressIcon",
    "color",
    "iconSize",
    "contentPadding",
    "orientation",
    "iconPosition",
    "size",
    "radius",
    "allowNextStepsSelect",
    "wrap",
    "labelPosition",
    "autoContrast",
    "keepMounted",
  ],
  parts: [
    "root",
    "steps",
    "separator",
    "content",
    "step",
    "stepLoader",
    "verticalSeparator",
    "stepWrapper",
    "stepIcon",
    "stepCompletedIcon",
    "stepIconContent",
    "stepBody",
    "stepLabel",
    "stepDescription",
  ],
  variables: [
    "--stepper-color",
    "--stepper-contrast-color",
    "--stepper-icon-size",
    "--stepper-content-padding",
    "--stepper-radius",
    "--stepper-fz",
  ],
  exports: ["StepperStep", "StepperCompleted", "createStepper"],
  polymorphic: false,
} as const satisfies Reference;

type StepperEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;

const step = { of: "Stepper.Step", part: "root" } as const;
const ofAStep = (part: string) => ({ of: "Stepper.Step", part }) as const;
const icon = ofAStep("stepIcon");
const content = { part: "content" } as const;
const separator = { part: "separator" } as const;
const steps = { part: "steps" } as const;

const stepper = (props: Props, children: readonly AnyNode[]): Node<"Stepper"> =>
  unbuilt("Stepper", props, children);

const stepOf = (index: number, props: Props = {}): Node<"Stepper.Step"> =>
  unbuilt("Stepper.Step", { label: `Label ${index}`, ...props }, `Content ${index}`);

const ofSteps = (props: Props, ...each: readonly Props[]): Node<"Stepper"> =>
  stepper(
    props,
    each.map((given, index) => stepOf(index, given)),
  );

const three = (props: Props = {}, second: Props = {}): Node<"Stepper"> =>
  ofSteps(props, {}, second, {});

const withCompleted = (props: Props = {}): Node<"Stepper"> =>
  stepper(props, [stepOf(0), stepOf(1), unbuilt("Stepper.Completed", {}, "All done")]);

type Drawn = Pick<Rendered, "all">;

const contentShown = ({ all }: Drawn) =>
  all(content)
    .filter((each) => each.checkVisibility())
    .map(({ textContent }) => textContent);

const states = ({ all }: Drawn) =>
  all(step).map(({ dataset }) =>
    "progress" in dataset ? "progress" : "completed" in dataset ? "completed" : "inactive",
  );

const activeOf = (drawn: Drawn) => states(drawn).indexOf("progress");

const pressable = ({ all }: Drawn) =>
  all(step).map((each) => each.tabIndex === 0 && "allowClick" in each.dataset);

const pressing = (rendered: Rendered, index: number) => {
  rendered.all(step)[index]?.click();
  rendered.update({});
};

const systemColor = (name: string) => computedAs("color", name);

const calls: unknown[] = [];
const hear = (given: unknown) => void calls.push(given);

const lengthOf = (element: HTMLElement, property: string) =>
  Number.parseFloat(computed(element, property));

const sizes = { xs: 28, sm: 32, md: 36, lg: 42, xl: 48 } as const;
const fontSizes = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 } as const;

const setByAnApp = [
  ["--stepper-color", olive, "background-color", icon],
  ["--stepper-contrast-color", salmon, "color", icon],
  ["--stepper-icon-size", "51px", "height", icon],
  ["--stepper-content-padding", "13px", "padding-top", content],
  ["--stepper-radius", "3px", "border-top-left-radius", icon],
  ["--stepper-fz", "21px", "font-size", icon],
] as const;

type Controller = NonNullable<PropsOf<"Stepper">["controller"]>;

type ControllerOptions = {
  readonly active?: () => number | undefined;
  readonly defaultActive?: number | (() => number | undefined);
  readonly onActiveChange?: (active: number) => void;
};

type Steppers = { readonly createStepper: (options?: ControllerOptions) => Controller };

function hooked(
  { exports, inside, update }: Rendered,
  options: ControllerOptions = {},
): Controller {
  const { createStepper } = exports as unknown as Steppers;
  const controller = inside(() => createStepper(options));
  update({ controller });
  return controller;
}

const entries: readonly StepperEntry[] = [
  {
    id: "Stepper.accessibility.list",
    says: "the steps are a list with one item for each step, and the lines between them are hidden from assistive technology",
    about: "part steps",
    fixture: three(),
    assert: ({ at, all }) => {
      expect(at(steps).getAttribute("role"), "role").toBe("list");
      expect(at(steps).querySelectorAll('[role="listitem"] > button'), "items").toHaveLength(3);
      expect(
        all(separator).map((line) => line.getAttribute("aria-hidden")),
        "lines",
      ).toEqual(["true", "true"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.accessibility.current",
    says: "the active step alone has aria-current=step, a written one replaces it, and undefined leaves it",
    about: "part step",
    fixture: three({ defaultActive: 1 }),
    assert: ({ all, update }) => {
      const written = () => all(step).map((each) => each.getAttribute("aria-current"));
      expect(written(), "at first").toEqual([null, "step", null]);
      update({ "aria-current": undefined }, 2);
      expect(written(), "undefined").toEqual([null, "step", null]);
      update({ attributes: { root: { "aria-current": "true" } } }, 2);
      expect(written(), "in attributes").toEqual([null, "true", null]);
      update({ attributes: undefined, "aria-current": "location" }, 2);
      expect(written(), "as a prop").toEqual([null, "location", null]);
    },
    status: "holds",
  },
  {
    id: "Stepper.accessibility.axe",
    says: "a stepper has no accessibility violation, in both orientations, with the label below, with a colour and while a step loads",
    about: "every part",
    fixture: three({ defaultActive: 1 }, { description: "Description 1" }),
    media: { reducedMotion: true },
    assert: async ({ axe, update }) => {
      expect(await axe(), "horizontal").toEqual([]);
      update({ labelPosition: "bottom", color: "green" });
      expect(await axe(), "label below").toEqual([]);
      update({ orientation: "vertical" });
      update({ loading: true }, 2);
      expect(await axe(), "vertical, loading").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Stepper.accessibility.name",
    says: "a step is named by the icon that shows, its label and its description, and the icon that moves away is hidden from assistive technology",
    about: "part stepIconContent",
    fixture: three({ active: 0 }, { description: "Description 1" }),
    assert: async ({ at, all, update }) => {
      expect(all(step)[1].textContent, "the text").toBe("2Label 1Description 1");
      expect(at(ofAStep("stepIconContent")).hasAttribute("aria-hidden"), "shown").toBe(false);
      update({ active: 1 });
      const tick = await vi.waitFor(() => at(ofAStep("stepCompletedIcon")));
      expect(at(ofAStep("stepIconContent")).getAttribute("aria-hidden"), "leaving").toBe("true");
      expect(tick.hasAttribute("aria-hidden"), "the tick").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Stepper.children.steps",
    says: "each Stepper.Step is a step in the order written, with a line between two of them, and only the active one shows its content",
    about: "prop children",
    fixture: three(),
    assert: (drawn) => {
      expect(
        drawn.all(step).map(({ textContent }) => textContent),
        "steps",
      ).toEqual(["1Label 0", "2Label 1", "3Label 2"]);
      expect([...drawn.at(steps).children].map((each) => each.getAttribute("role"))).toEqual([
        "listitem",
        null,
        "listitem",
        null,
        "listitem",
      ]);
      expect(contentShown(drawn), "content").toEqual(["Content 0"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.children.others",
    says: "an element that is no Stepper.Step takes a place among the steps, with no content of its own",
    about: "prop children",
    fixture: stepper({ defaultActive: 1 }, [
      stepOf(0),
      unbuilt("Box", { "data-other": "" }, "Other"),
      stepOf(2),
    ]),
    assert: (drawn) => {
      const other = drawn.root.querySelector("[data-other]");
      expect(other?.parentElement?.getAttribute("role"), "in the list").toBe("listitem");
      expect(contentShown(drawn), "its content").toEqual([]);
      expect(states(drawn), "the steps around it").toEqual(["completed", "inactive"]);
      drawn.update({ defaultActive: 1 });
      pressing(drawn, 1);
      expect(contentShown(drawn), "the step after it").toEqual(["Content 2"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.active.uncontrolled",
    says: "it starts at defaultActive, 0 unless given, a press on any step selects it, forth and back, and tells onActiveChange its index",
    about: "prop defaultActive",
    fixture: three({ defaultActive: 1, onActiveChange: hear }),
    assert: (drawn) => {
      calls.length = 0;
      expect(contentShown(drawn), "at first").toEqual(["Content 1"]);
      for (const index of [2, 0, 1]) {
        pressing(drawn, index);
        expect(contentShown(drawn), `step ${index}`).toEqual([`Content ${index}`]);
      }
      expect(calls, "told").toEqual([2, 0, 1]);
      pressing(drawn, 1);
      expect(calls, "a press on the active step").toHaveLength(3);
    },
    status: "holds",
  },
  {
    id: "Stepper.active.controlled",
    says: "a given active stays until the app gives another, and a press only tells onActiveChange",
    about: "prop active",
    fixture: three({ active: 0, onActiveChange: hear }),
    assert: (drawn) => {
      calls.length = 0;
      pressing(drawn, 1);
      expect(states(drawn), "refused").toEqual(["progress", "inactive", "inactive"]);
      expect(calls, "told").toEqual([1]);
      drawn.update({ active: 1 });
      expect(states(drawn), "taken").toEqual(["completed", "progress", "inactive"]);
      expect(contentShown(drawn), "its content").toEqual(["Content 1"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.active.no-handler",
    says: "with active and neither onActiveChange nor onStepClick no step takes a press or the Tab key, and one handler gives both back",
    about: "prop onActiveChange",
    fixture: three({ active: 1 }),
    assert: (drawn) => {
      const { all, update } = drawn;
      const none = [false, false, false];
      const every = [true, true, true];
      expect(pressable(drawn), "no handler").toEqual(none);
      expect(
        all(step).map((each) => computed(each, "cursor")),
        "cursor",
      ).toEqual(["default", "default", "default"]);
      update({ onStepClick: hear });
      expect(pressable(drawn), "onStepClick").toEqual(every);
      update({ onStepClick: undefined, onActiveChange: hear });
      expect(pressable(drawn), "onActiveChange").toEqual(every);
      update({ onActiveChange: undefined, active: undefined });
      expect(pressable(drawn), "a stepper that holds its step").toEqual(every);
    },
    status: "holds",
  },
  {
    id: "Stepper.active.step-click",
    says: "onStepClick is called with the index of each step that takes a press, the active one included, after the step is asked for",
    about: "prop onStepClick",
    fixture: three({
      onStepClick: (index: number) => calls.push(`click ${index}`),
      onActiveChange: (index: number) => calls.push(`ask ${index}`),
    }),
    assert: (drawn) => {
      calls.length = 0;
      pressing(drawn, 2);
      pressing(drawn, 2);
      expect(calls, "called").toEqual(["ask 2", "click 2", "click 2"]);
      drawn.update({ allowStepClick: false }, 1);
      pressing(drawn, 0);
      expect(calls, "a step that takes no press").toHaveLength(3);
    },
    status: "holds",
  },
  {
    id: "Stepper.active.out-of-range",
    says: "an active index past the last step completes every step and shows no content without a Stepper.Completed, and one below 0 leaves every step inactive",
    about: "prop active",
    fixture: three({ active: 7 }),
    assert: (drawn) => {
      expect(states(drawn), "7").toEqual(["completed", "completed", "completed"]);
      expect(contentShown(drawn), "7: content").toEqual([]);
      drawn.update({ active: -1 });
      expect(states(drawn), "-1").toEqual(["inactive", "inactive", "inactive"]);
      expect(contentShown(drawn), "-1: content").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Stepper.selection.linear",
    says: "allowNextStepsSelect={false} lets only completed steps be selected",
    about: "prop allowNextStepsSelect",
    fixture: three({ defaultActive: 1, allowNextStepsSelect: false }),
    assert: (drawn) => {
      expect(pressable(drawn), "at step 1").toEqual([true, false, false]);
      pressing(drawn, 2);
      expect(activeOf(drawn), "a later step").toBe(1);
      pressing(drawn, 0);
      expect(activeOf(drawn), "a completed step").toBe(0);
      expect(pressable(drawn), "at step 0").toEqual([false, false, false]);
      drawn.update({ allowNextStepsSelect: true });
      expect(pressable(drawn), "allowed").toEqual([true, true, true]);
    },
    status: "holds",
  },
  {
    id: "Stepper.selection.step-select",
    says: "allowStepSelect on a step replaces what allowNextStepsSelect gives, both ways",
    about: "export StepperStep",
    fixture: ofSteps(
      { allowNextStepsSelect: false, defaultActive: 1 },
      { allowStepSelect: false },
      {},
      { allowStepSelect: true },
    ),
    assert: (drawn) => {
      expect(pressable(drawn), "linear").toEqual([false, false, true]);
      pressing(drawn, 0);
      expect(activeOf(drawn), "a completed step that is closed").toBe(1);
      pressing(drawn, 2);
      expect(activeOf(drawn), "a later step that is open").toBe(2);
    },
    status: "holds",
  },
  {
    id: "Stepper.selection.step-click",
    says: "allowStepClick={false} on a step keeps presses and the Tab key off it, whatever allowStepSelect is, and its onClick still runs",
    about: "export StepperStep",
    fixture: three(
      {},
      { allowStepClick: false, allowStepSelect: true, onClick: () => hear("own") },
    ),
    assert: (drawn) => {
      calls.length = 0;
      expect(pressable(drawn), "closed").toEqual([true, false, true]);
      pressing(drawn, 1);
      expect([activeOf(drawn), ...calls], "pressed").toEqual([0, "own"]);
      drawn.update({ allowStepClick: true }, 2);
      expect(pressable(drawn), "open").toEqual([true, true, true]);
    },
    status: "holds",
  },
  {
    id: "Stepper.selection.disabled",
    says: "a disabled step takes no press and no Tab key, looks as one that takes none, and keeps the press from what lies behind it",
    about: "export StepperStep",
    fixture: three({ onActiveChange: hear }, { disabled: true }),
    assert: (drawn) => {
      calls.length = 0;
      expect(pressable(drawn), "disabled").toEqual([true, false, true]);
      const [, closed] = drawn.all(step);
      expect(computed(closed, "cursor"), "cursor").toBe("default");
      const { left, top, width, height } = closed.getBoundingClientRect();
      const met = document.elementFromPoint(left + width / 2, top + height / 2);
      expect(met?.closest("button"), "what a press meets").toBe(closed);
      pressing(drawn, 1);
      expect([activeOf(drawn), ...calls], "pressed").toEqual([0]);
      drawn.update({ disabled: false }, 2);
      expect(pressable(drawn), "enabled").toEqual([true, true, true]);
    },
    status: "holds",
  },
  {
    id: "Stepper.selection.own-click",
    says: "a step's own onClick runs before the step is selected",
    about: "export StepperStep",
    fixture: three({ onActiveChange: hear }, { onClick: () => hear("own") }),
    assert: (drawn) => {
      calls.length = 0;
      pressing(drawn, 1);
      expect(calls, "calls").toEqual(["own", 1]);
      expect(activeOf(drawn), "the active step").toBe(1);
    },
    status: "holds",
  },
  {
    id: "Stepper.step.given-index",
    says: "step on a Stepper.Step is the index it shows, compares with the active one and asks for, and its content follows its place",
    about: "export StepperStep",
    fixture: three({ onActiveChange: hear }, { step: 5 }),
    assert: (drawn) => {
      calls.length = 0;
      expect(drawn.all(step)[1].textContent, "its number").toBe("6Label 1");
      pressing(drawn, 1);
      expect(calls, "asked").toEqual([5]);
      expect(states(drawn), "the states").toEqual(["completed", "progress", "completed"]);
      expect(contentShown(drawn), "past the last place").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Stepper.step.given-state",
    says: "state on a Stepper.Step replaces the one it takes from the active step, and its content does not follow it",
    about: "export StepperStep",
    fixture: three({}, { state: "stepCompleted" }),
    assert: (drawn) => {
      expect(states(drawn), "completed").toEqual(["progress", "completed", "inactive"]);
      drawn.update({ state: "stepProgress" }, 2);
      expect(states(drawn), "in progress").toEqual(["progress", "progress", "inactive"]);
      expect(contentShown(drawn), "the content").toEqual(["Content 0"]);
      drawn.update({ state: undefined }, 2);
      expect(states(drawn), "without it").toEqual(["progress", "inactive", "inactive"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.completed.content",
    says: "Stepper.Completed shows its content once the active index is past the last step, in place of a step's, and is no step itself",
    about: "export StepperCompleted",
    fixture: withCompleted({ active: 1 }),
    assert: (drawn) => {
      expect(drawn.all(step), "steps").toHaveLength(2);
      expect(contentShown(drawn), "at the last step").toEqual(["Content 1"]);
      for (const active of [2, 9]) {
        drawn.update({ active });
        expect(contentShown(drawn), `active ${active}`).toEqual(["All done"]);
      }
      drawn.update({ active: 0 });
      expect(contentShown(drawn), "back").toEqual(["Content 0"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.content.made-once",
    says: "the content of a step is created when the step becomes active and removed after, so a press creates one content and no other",
    about: "part content",
    fixture: stepper(
      {},
      [0, 1, 2].map((index) =>
        unbuilt("Stepper.Step", { label: `Label ${index}` }, [
          unbuilt("Box", { ref: () => hear(index) }, `Content ${index}`),
        ]),
      ),
    ),
    assert: (drawn) => {
      expect(calls.splice(0).slice(-1), "at first").toEqual([0]);
      const [first] = drawn.all(content);
      pressing(drawn, 1);
      expect(calls.splice(0), "a press").toEqual([1]);
      expect(first.isConnected, "the content before").toBe(false);
      expect(drawn.all(content), "content on the page").toHaveLength(1);
      drawn.update({ size: "lg", color: "green" });
      expect(calls.splice(0), "a change of the look").toEqual([]);
      pressing(drawn, 0);
      expect(calls.splice(0), "back").toEqual([0]);
    },
    status: "holds",
  },
  {
    id: "Stepper.content.kept",
    says: "keepMounted creates every content at once, hides those that are not active, Stepper.Completed's too, and keeps their elements",
    about: "prop keepMounted",
    fixture: stepper({ keepMounted: true }, [
      unbuilt("Stepper.Step", { label: "A" }, [
        unbuilt("Box", { component: "input", "aria-label": "Name" }),
      ]),
      stepOf(1),
      unbuilt("Stepper.Completed", {}, "All done"),
    ]),
    assert: (drawn) => {
      const kept = drawn.all(content);
      expect(
        kept.map((each) => each.hidden),
        "hidden",
      ).toEqual([false, true, true]);
      const input = drawn.root.querySelector("input");
      if (input === null) throw new Error("the first step has no field");
      input.value = "typed";
      pressing(drawn, 1);
      expect(contentShown(drawn), "after a press").toEqual(["Content 1"]);
      expect(drawn.all(content), "the same elements").toEqual(kept);
      pressing(drawn, 0);
      expect([input.isConnected, input.value], "the field").toEqual([true, "typed"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.content.none",
    says: "a step with no children shows no content box",
    about: "part content",
    fixture: stepper({}, [unbuilt("Stepper.Step", { label: "A" })]),
    assert: ({ all, update }) => {
      expect(all(content), "without").toHaveLength(0);
      update({ children: "Text" }, 1);
      expect(
        all(content).map(({ textContent }) => textContent),
        "with",
      ).toEqual(["Text"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.controller.owns",
    says: "a controller holds the active step: active, defaultActive and onActiveChange beside it are ignored, a press asks it, and the steps take presses without a handler",
    about: "prop controller",
    fixture: three({ keepMounted: true, active: 2, defaultActive: 2, onActiveChange: hear }),
    assert: (drawn) => {
      const told: number[] = [];
      calls.length = 0;
      const controller = hooked(drawn, {
        defaultActive: 1,
        onActiveChange: (active) => told.push(active),
      });
      expect(activeOf(drawn), "its default").toBe(1);
      drawn.update({ onActiveChange: undefined });
      expect(pressable(drawn), "pressable").toEqual([true, true, true]);
      pressing(drawn, 2);
      expect([controller.getActive(), activeOf(drawn), ...told], "pressed").toEqual([2, 2, 2]);
      expect(calls, "the stepper's own handler").toEqual([]);
      controller.previous();
      drawn.update({});
      expect(contentShown(drawn), "previous").toEqual(["Content 1"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.controller.null",
    says: "null for controller is as none: active holds the step, and without a handler the steps take no press",
    about: "prop controller",
    fixture: three({ controller: null, active: 2 }),
    assert: (drawn) => {
      expect(activeOf(drawn), "active").toBe(2);
      expect(pressable(drawn), "pressable").toEqual([false, false, false]);
    },
    status: "holds",
  },
  {
    id: "Stepper.controller.registers",
    says: "a Stepper tells its controller how many steps it has, and lets go of them when it gets another controller",
    about: "prop controller",
    fixture: three({ keepMounted: true }),
    assert: (drawn) => {
      const first = hooked(drawn);
      expect([first.getStepCount(), first.isLast()], "three steps").toEqual([3, false]);
      const second = hooked(drawn, { defaultActive: 2 });
      expect([first.getStepCount(), second.getStepCount()], "another").toEqual([0, 3]);
      expect(second.isLast(), "at the last step").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Stepper.controller.completed",
    says: "next stops at Stepper.Completed where there is one, and at the last step where there is none",
    about: "prop controller",
    fixture: withCompleted({ keepMounted: true }),
    assert: (drawn) => {
      const controller = hooked(drawn);
      for (let times = 0; times < 4; times += 1) controller.next();
      drawn.update({});
      expect([controller.active(), controller.isLast()], "with it").toEqual([2, false]);
      expect(contentShown(drawn), "shown").toEqual(["All done"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.hook.moves",
    says: "createStepper starts at 0, moves by next, previous, first, last and complete inside the steps, and several moves of one tick follow each other",
    about: "export createStepper",
    fixture: three({ keepMounted: true }),
    assert: (drawn) => {
      const controller = hooked(drawn);
      const after = (...moves: (() => void)[]) => {
        for (const move of moves) move();
        const staged = controller.getActive();
        drawn.update({});
        expect(controller.active(), "what the tick led to").toBe(staged);
        return staged;
      };
      const { complete, first, last, next, previous } = controller;
      expect(controller.active(), "at first").toBe(0);
      expect(after(previous), "previous at the first step").toBe(0);
      expect(after(next, next), "next twice").toBe(2);
      expect(after(next), "next at the last step").toBe(2);
      expect(after(first), "first").toBe(0);
      expect(after(last), "last").toBe(2);
      expect(after(complete), "complete").toBe(3);
      expect(after(next), "next past the end").toBe(3);
      expect(after(previous, previous), "previous twice").toBe(1);
    },
    status: "holds",
  },
  {
    id: "Stepper.hook.reads",
    says: "isCompleted, isFirst and isLast follow the active step",
    about: "export createStepper",
    fixture: three({ keepMounted: true }),
    assert: (drawn) => {
      const controller = hooked(drawn);
      const read = () => [
        controller.isFirst(),
        controller.isLast(),
        controller.isCompleted(0),
        controller.isCompleted(1),
      ];
      expect(read(), "the first step").toEqual([true, false, false, false]);
      controller.next();
      expect(read(), "asked, before the page follows").toEqual([false, false, true, false]);
      controller.last();
      drawn.update({});
      expect(read(), "the last step").toEqual([false, true, true, true]);
      controller.complete();
      expect(read(), "completed").toEqual([false, false, true, true]);
    },
    status: "holds",
  },
  {
    id: "Stepper.hook.no-steps",
    says: "with no Stepper beside it createStepper has 0 steps, next, last and complete do nothing, isLast is false, and setActive sets any index",
    about: "export createStepper",
    fixture: fixture("Box", {}, "Target"),
    assert: ({ exports, inside, update }) => {
      const { createStepper } = exports as unknown as Steppers;
      const controller = inside(() => createStepper());
      controller.next();
      controller.last();
      controller.complete();
      update({});
      expect([controller.active(), controller.getStepCount(), controller.isLast()]).toEqual([
        0,
        0,
        false,
      ]);
      controller.setActive(12);
      update({});
      expect(controller.active(), "setActive").toBe(12);
      controller.next();
      expect(controller.getActive(), "next from there").toBe(12);
      controller.previous();
      expect(controller.getActive(), "previous").toBe(11);
      controller.first();
      expect(controller.getActive(), "first").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Stepper.hook.registrations",
    says: "registerSteps gives a function that lets go of its own steps, and does nothing once others are registered",
    about: "export createStepper",
    fixture: fixture("Box", {}, "Target"),
    assert: ({ exports, inside, update }) => {
      const { createStepper } = exports as unknown as Steppers;
      const controller = inside(() => createStepper());
      const count = () => {
        update({});
        return controller.getStepCount();
      };
      const letGoOfTheFirst = controller.registerSteps(3, false);
      expect(count(), "the first").toBe(3);
      const letGoOfTheSecond = controller.registerSteps(5, true);
      letGoOfTheFirst();
      expect(count(), "the second stays").toBe(5);
      letGoOfTheSecond();
      expect(count(), "let go").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Stepper.hook.controlled",
    says: "createStepper with active leaves the step to the app, tells onActiveChange each request, and reads defaultActive given as an accessor",
    about: "export createStepper",
    fixture: three({ keepMounted: true }),
    assert: (drawn) => {
      const asked: number[] = [];
      const held = hooked(drawn, { active: () => 1, onActiveChange: (to) => asked.push(to) });
      held.next();
      held.previous();
      drawn.update({});
      expect([held.active(), held.getActive(), activeOf(drawn)], "stays").toEqual([1, 1, 1]);
      expect(asked, "asked").toEqual([2, 0]);
      const own = hooked(drawn, { defaultActive: () => 2 });
      expect(own.active(), "an accessor").toBe(2);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.number",
    says: "a step shows its number until it is completed, then a tick in its place",
    about: "part stepIcon",
    fixture: three({ defaultActive: 1 }),
    media: { reducedMotion: true },
    assert: ({ all }) => {
      expect(
        all(icon).map((each) => each.textContent),
        "numbers",
      ).toEqual(["", "2", "3"]);
      expect(
        all(icon).map((each) => each.querySelectorAll("svg").length),
        "ticks",
      ).toEqual([1, 0, 0]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.of-the-stepper",
    says: "icon, progressIcon and completedIcon on the Stepper draw in every step in that state, progressIcon over icon",
    about: "prop progressIcon",
    fixture: three({ defaultActive: 1, icon: "i", progressIcon: "p", completedIcon: "c" }),
    media: { reducedMotion: true },
    assert: ({ all, update }) => {
      const drawn = () => all(icon).map((each) => each.textContent);
      expect(drawn(), "given").toEqual(["c", "p", "i"]);
      update({ progressIcon: undefined });
      expect(drawn(), "without progressIcon").toEqual(["c", "i", "i"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.of-a-step",
    says: "icon, progressIcon and completedIcon on a step replace the Stepper's",
    about: "prop completedIcon",
    fixture: three(
      { active: 0, icon: "i", progressIcon: "p", completedIcon: "c" },
      { icon: "own i", progressIcon: "own p", completedIcon: "own c" },
    ),
    media: { reducedMotion: true },
    assert: ({ all, update }) => {
      const drawn = () => all(icon)[1].textContent;
      expect(drawn(), "inactive").toBe("own i");
      update({ active: 1 });
      expect(drawn(), "active").toBe("own p");
      update({ active: 2 });
      expect(drawn(), "completed").toBe("own c");
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.component",
    says: "an icon, a label and a description given as components are given the step's index",
    about: "prop icon",
    fixture: three(
      { icon: (props: { step: number }) => () => `no. ${props.step}` },
      {
        label: (props: { step: number }) => () => `label ${props.step}`,
        description: (props: { step: number }) => () => `description ${props.step}`,
      },
    ),
    assert: ({ all }) => {
      expect(
        all(step).map(({ textContent }) => textContent),
        "drawn",
      ).toEqual(["no. 0Label 0", "no. 1label 1description 1", "no. 2Label 2"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.leaving",
    says: "the icon of the active step stays as it was while it slides out of a step that is completed",
    about: "part stepIconContent",
    fixture: three({ active: 0, icon: "i", progressIcon: "p" }),
    assert: async ({ at, update }) => {
      update({ active: 1 });
      const tick = await vi.waitFor(() => at(ofAStep("stepCompletedIcon")));
      expect(at(ofAStep("stepIconContent")).textContent, "sliding out").toBe("p");
      expect(tick.querySelectorAll("svg"), "sliding in").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.none",
    says: "withIcon={false} leaves the icon and the line under it out, and the label stays",
    about: "part stepWrapper",
    fixture: three({ orientation: "vertical" }, { withIcon: false }),
    assert: ({ all, update }) => {
      const drawn = () => ["stepWrapper", "verticalSeparator"].map((part) => all(ofAStep(part)));
      expect(
        drawn().map(({ length }) => length),
        "without",
      ).toEqual([2, 1]);
      expect(all(step)[1].textContent, "the label").toBe("Label 1");
      const [start, label] = [all(step)[1], all(ofAStep("stepLabel"))[1]].map(
        (each) => each.getBoundingClientRect().left,
      );
      expect(label - start, "the room before it").toBe(12);
      update({ withIcon: true }, 2);
      expect(
        drawn().map(({ length }) => length),
        "with",
      ).toEqual([3, 2]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.loader-attributes",
    says: "an attribute given to the loader of a step is an attribute, also when it is named like a prop of the Loader",
    about: "part stepLoader",
    fixture: three(
      {},
      { loading: true, attributes: { stepLoader: { p: "5", "data-given": "v" } } },
    ),
    assert: ({ at }) => {
      const drawn = at(ofAStep("stepLoader"));
      expect([drawn.getAttribute("p"), drawn.getAttribute("data-given")]).toEqual(["5", "v"]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icons.loading",
    says: "loading draws a Loader in place of the icon, half its size, in the colour of the step, and in the colour of the tick once completed",
    about: "part stepLoader",
    fixture: three(
      { active: 1, color: salmon },
      { loading: true, icon: "i", progressIcon: "p", completedIcon: "c" },
    ),
    media: { reducedMotion: true },
    assert: ({ all, at, update }) => {
      const loader = () => at(ofAStep("stepLoader"));
      const paint = () => computed(loader(), "--loader-color");
      expect(all(ofAStep("stepLoader")), "one loader").toHaveLength(1);
      expect(all(icon)[1].textContent, "no icon").toBe("");
      expect(computed(loader(), "--loader-size"), "its size").toContain("/ 2");
      expect(paint(), "in progress").toBe(salmon);
      update({ color: olive }, 2);
      expect(paint(), "the step's own colour").toBe(olive);
      update({ active: 2 });
      expect(paint(), "completed").toBe("currentColor");
      update({ loading: false }, 2);
      expect(all(ofAStep("stepLoader")), "off").toHaveLength(0);
      expect(all(icon)[1].textContent, "its icon").toBe("c");
    },
    status: "holds",
  },
  {
    id: "Stepper.body.shown",
    says: "the body shows with a label or a description, each in its own part, and not without both",
    about: "part stepBody",
    fixture: stepper({}, [unbuilt("Stepper.Step", {})]),
    assert: ({ all, update }) => {
      const drawn = () =>
        ["stepBody", "stepLabel", "stepDescription"].map((part) => all(ofAStep(part)).length);
      expect(drawn(), "neither").toEqual([0, 0, 0]);
      update({ label: "Label" }, 1);
      expect(drawn(), "a label").toEqual([1, 1, 0]);
      update({ label: undefined, description: "Description" }, 1);
      expect(drawn(), "a description").toEqual([1, 0, 1]);
    },
    status: "holds",
  },
  {
    id: "Stepper.color.given",
    says: "color paints the active and the completed steps, and a step's own color replaces it",
    about: "prop color",
    fixture: three({ defaultActive: 1, color: salmon }),
    media: { reducedMotion: true },
    assert: ({ all, update }) => {
      const nothing = "rgba(0, 0, 0, 0)";
      const edges = () => all(icon).map((each) => computed(each, "border-top-color"));
      expect(edges(), "the edge of the active one").toEqual([nothing, salmon, nothing]);
      expect(backgroundOf(all(icon)[0]), "a completed icon").toBe(salmon);
      update({ color: olive }, 1);
      expect(edges(), "another step's").toEqual([nothing, salmon, nothing]);
      expect(backgroundOf(all(icon)[0]), "its icon").toBe(olive);
    },
    status: "holds",
  },
  {
    id: "Stepper.color.auto-contrast",
    says: "the tick is dark on a light colour, and white there with autoContrast={false}, also where a step gives the colour",
    about: "prop autoContrast",
    fixture: ofSteps({ defaultActive: 2, color: "#ffff00" }, {}, { color: "#ffff66" }, {}),
    media: { reducedMotion: true },
    assert: ({ all, update }) => {
      const ticks = () => all(icon).slice(0, 2).map(textOf);
      const white = "rgb(255, 255, 255)";
      expect(ticks().includes(white), "unless given").toBe(false);
      update({ autoContrast: false });
      expect(ticks(), "off").toEqual([white, white]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icon-size.given",
    says: "iconSize sets the width and the height of every icon, and a step's own iconSize that of its icon",
    about: "prop iconSize",
    fixture: three({ iconSize: 60 }, { iconSize: "30px" }),
    assert: ({ all }) => {
      expect(
        all(icon).map((each) => [each.offsetWidth, each.offsetHeight]),
        "drawn",
      ).toEqual([
        [60, 60],
        [30, 30],
        [60, 60],
      ]);
    },
    status: "holds",
  },
  {
    id: "Stepper.content-padding.given",
    says: "contentPadding is the room above the content, the scale's md unless given",
    about: "prop contentPadding",
    fixture: three(),
    assert: ({ at, update }) => {
      const room = () => computed(at(content), "padding-top");
      expect(room(), "unless given").toBe("16px");
      update({ contentPadding: "xl" });
      expect(room(), "xl").toBe("32px");
      update({ contentPadding: 7 });
      expect(room(), "7").toBe("7px");
    },
    status: "holds",
  },
  {
    id: "Stepper.size.named",
    says: "size sets the size of the icons, of the label and of the description, and data-size",
    about: "prop size",
    fixture: three({}, { description: "Description" }),
    assert: ({ root, at, update }) => {
      for (const size of ["xs", "sm", "md", "lg", "xl"] as const) {
        update({ size });
        expect(at(icon).offsetHeight, `${size}: icon`).toBe(sizes[size]);
        expect(
          [icon, ofAStep("stepLabel")].map((part) => lengthOf(at(part), "font-size")),
          `${size}: text`,
        ).toEqual([fontSizes[size], fontSizes[size]]);
        expect(lengthOf(at(ofAStep("stepDescription")), "font-size"), `${size}: small`).toBe(
          fontSizes[size] - 2,
        );
        expect(root.dataset.size, "data-size").toBe(size);
      }
    },
    status: "holds",
  },
  {
    id: "Stepper.radius.given",
    says: "radius rounds the icons, by a key of the scale or a number, and they are circles without it",
    about: "prop radius",
    fixture: three(),
    assert: ({ at, update }) => {
      const corner = () => computed(at(icon), "border-top-left-radius");
      expect(Number.parseFloat(corner()), "unless given").toBeGreaterThan(18);
      update({ radius: "sm" });
      expect(corner(), "sm").toBe("4px");
      update({ radius: 0 });
      expect(corner(), "0").toBe("0px");
    },
    status: "holds",
  },
  {
    id: "Stepper.orientation.vertical",
    says: "orientation=vertical stacks the steps with a line under each icon but the last, and draws no line beside them",
    about: "prop orientation",
    fixture: three({ defaultActive: 1, orientation: "vertical" }),
    media: { reducedMotion: true },
    assert: ({ at, all, update }) => {
      expect(at(steps).dataset.orientation, "data-orientation").toBe("vertical");
      expect(all(separator), "lines beside").toHaveLength(0);
      const lines = all(ofAStep("verticalSeparator"));
      expect(lines, "lines under").toHaveLength(2);
      const boxes = all(icon).map((each) => each.getBoundingClientRect());
      for (const [index, line] of lines.entries()) {
        const box = line.getBoundingClientRect();
        expect(box.height, `line ${index}`).toBeGreaterThan(20);
        expect(box.top, "below its icon").toBeGreaterThanOrEqual(boxes[index].bottom);
        expect(box.bottom, "above the next one").toBeLessThanOrEqual(boxes[index + 1].top);
        expect(box.left + box.width / 2, "in the middle").toBeCloseTo(
          boxes[index].left + boxes[index].width / 2,
          1,
        );
      }
      expect(
        lines.map((line) => "active" in line.dataset),
        "coloured",
      ).toEqual([true, false]);
      expect(backgroundOf(lines[0]), "their colour").not.toBe(backgroundOf(lines[1]));
      update({ orientation: "horizontal" });
      expect(all(ofAStep("verticalSeparator")), "horizontal").toHaveLength(0);
      expect(all(separator), "horizontal lines").toHaveLength(2);
    },
    status: "holds",
  },
  {
    id: "Stepper.orientation.of-a-step",
    says: "orientation on a step draws the line under its icon or leaves it out",
    about: "part verticalSeparator",
    fixture: three({ orientation: "vertical" }, { orientation: "horizontal" }),
    assert: ({ all }) => {
      expect(all(ofAStep("verticalSeparator")), "lines").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Stepper.separator.active",
    says: "the line after a completed step is filled with the colour, from the side the text starts, and the others are not",
    about: "part separator",
    fixture: three({ defaultActive: 1, w: 700, color: salmon }),
    media: { reducedMotion: true },
    assert: ({ all, update }) => {
      const filled = () =>
        all(separator).map((line) => {
          const { backgroundColor, width } = getComputedStyle(line, "::before");
          return [backgroundColor, Math.round(Number.parseFloat(width) - line.clientWidth) === 0];
        });
      expect(filled(), "at step 1").toEqual([
        [salmon, true],
        [salmon, false],
      ]);
      update({ dir: "rtl" });
      expect(filled()[0], "right to left").toEqual([salmon, true]);
    },
    status: "holds",
  },
  {
    id: "Stepper.icon-position.right",
    says: "iconPosition=right puts the icon after the label, and a step's own iconPosition replaces it",
    about: "prop iconPosition",
    fixture: three({ iconPosition: "right" }, { iconPosition: "left" }),
    assert: ({ root, all, update }) => {
      const iconFirst = () =>
        all(step).map((each) => {
          const [mark, body] = [...each.children].map((part) => part.getBoundingClientRect().left);
          return mark < body;
        });
      expect(iconFirst(), "right").toEqual([false, true, false]);
      expect(root.querySelector("[data-icon-position]")?.getAttribute("data-icon-position")).toBe(
        "right",
      );
      update({ labelPosition: "bottom" });
      const [mark, body] = [...all(step)[0].children].map((part) => part.getBoundingClientRect());
      expect(mark.bottom, "a label below wins").toBeLessThanOrEqual(body.top);
      update({ labelPosition: undefined, dir: "rtl" });
      expect(iconFirst(), "right to left").toEqual([true, false, true]);
    },
    status: "holds",
  },
  {
    id: "Stepper.label-position.bottom",
    says: "labelPosition=bottom puts the label under the icon, in its middle, the lines at the middle of the icons, and does nothing in a vertical stepper",
    about: "prop labelPosition",
    fixture: three({ labelPosition: "bottom", w: 600 }),
    assert: ({ all, update }) => {
      const middle = ({ left, width }: DOMRect) => left + width / 2;
      const [mark, body] = [...all(step)[1].children].map((part) => part.getBoundingClientRect());
      expect(body.top, "below").toBeGreaterThan(mark.bottom);
      expect(middle(body), "in the middle").toBeCloseTo(middle(mark), 0);
      const line = all(separator)[0].getBoundingClientRect();
      expect(line.top + line.height / 2, "the line").toBeCloseTo(mark.top + mark.height / 2, 0);
      update({ orientation: "vertical" });
      expect(all(step)[1].hasAttribute("data-label-position"), "vertical").toBe(false);
      const [beside, text] = [...all(step)[1].children].map((part) => part.getBoundingClientRect());
      expect(text.left, "beside").toBeGreaterThanOrEqual(beside.right);
    },
    status: "holds",
  },
  {
    id: "Stepper.wrap.narrow",
    says: "steps that do not fit move to the next line, with wrap={false} they stay on one, and a vertical stepper has no data-wrap",
    about: "prop wrap",
    fixture: three({ w: 260 }),
    assert: ({ at, all, update }) => {
      const lines = () => new Set(all(step).map((each) => each.getBoundingClientRect().top)).size;
      expect(lines(), "wrap").toBeGreaterThan(1);
      expect("wrap" in at(steps).dataset, "data-wrap").toBe(true);
      update({ wrap: false });
      expect(lines(), "wrap={false}").toBe(1);
      update({ wrap: true, orientation: "vertical" });
      expect("wrap" in at(steps).dataset, "vertical").toBe(false);
    },
    status: "holds",
  },
  ...setByAnApp.map(([variable, value, property, part]): StepperEntry => ({
    id: `Stepper.variables.${variable.slice("--stepper-".length)}`,
    says: `${variable} given in the root's style sets the ${property} of the ${part.part}`,
    about: `variable ${variable}`,
    fixture: three({ defaultActive: 1, style: { [variable]: value } }),
    media: { reducedMotion: true },
    assert: ({ at }) => {
      expect(computed(at(part), property), property).toBe(value);
    },
    status: "holds",
  })),
  ...["flex", "grid", "block"].flatMap((display) =>
    ["horizontal", "vertical"].map((orientation): StepperEntry => ({
      id: `Stepper.display.${orientation}-${display}`,
      says: `under display=${display} on the root a ${orientation} stepper's steps, lines and content keep their room`,
      about: "part root",
      fixture: three({ display, orientation, w: 700 }, { description: "Description" }),
      assert: ({ all }) => {
        for (const each of [...all(step), ...all(icon), ...all(content)]) {
          expect(each.offsetWidth, `${each.className}: width`).toBeGreaterThanOrEqual(36);
          expect(each.offsetHeight, `${each.className}: height`).toBeGreaterThanOrEqual(24);
        }
        for (const line of all(separator)) {
          expect([line.offsetWidth, line.offsetHeight], "a line").toEqual([expect.any(Number), 2]);
          expect(line.offsetWidth, "its width").toBeGreaterThanOrEqual(16);
        }
      },
      status: "holds",
    })),
  ),
  {
    id: "Stepper.step.display",
    says: "a step given another display keeps the size of its icon, and its label stays readable",
    about: "part step",
    fixture: three(),
    assert: ({ all, update }) => {
      for (const display of ["block", "grid", "inline-flex"]) {
        update({ display }, 2);
        const [, drawn] = all(icon);
        expect([drawn.offsetWidth, drawn.offsetHeight], display).toEqual([36, 36]);
        expect(all(ofAStep("stepLabel"))[1].offsetHeight, `${display}: label`).toBeGreaterThan(10);
      }
    },
    status: "holds",
  },
  {
    id: "Stepper.step.text",
    says: "a press that is held selects no text of a step, and no light of the browser's own shows on it",
    about: "part step",
    fixture: three(),
    assert: ({ at }) => {
      expect(computed(at(step), "user-select"), "user-select").toBe("none");
      if (CSS.supports("-webkit-tap-highlight-color", "transparent")) {
        expect(computed(at(step), "-webkit-tap-highlight-color"), "the tap").toBe(
          "rgba(0, 0, 0, 0)",
        );
      }
      expect(computed(at(step), "touch-action"), "touch-action").toBe("manipulation");
    },
    status: "holds",
  },
  {
    id: "Stepper.motion.reduced",
    says: "under prefers-reduced-motion: reduce the icon changes at once, and no part of a step or a line moves",
    about: "part stepIcon",
    fixture: three({ active: 0 }),
    media: { reducedMotion: true },
    assert: ({ root, at, all, update }) => {
      update({ active: 1 });
      expect(all(ofAStep("stepIconContent")), "the number is gone").toHaveLength(2);
      expect(at(ofAStep("stepCompletedIcon")).textContent, "the tick").toBe("");
      expect(root.getAnimations({ subtree: true }), "moving").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Stepper.forced-colors.icons",
    says: "with forced colours the edge of each icon and the lines show the state in the system's colours",
    about: "part stepIcon",
    fixture: three({ defaultActive: 1, w: 700, color: salmon }),
    media: { forcedColors: true },
    assert: ({ all, update }) => {
      const [quiet, marked] = ["GrayText", "Highlight"].map(systemColor);
      expect(
        all(icon).map((each) => computed(each, "border-top-color")),
        "edges",
      ).toEqual([marked, marked, quiet]);
      expect(
        all(separator).map((line) => [
          getComputedStyle(line).backgroundColor,
          getComputedStyle(line, "::before").backgroundColor,
        ]),
        "lines",
      ).toEqual([
        [quiet, marked],
        [quiet, marked],
      ]);
      update({ orientation: "vertical" });
      expect(all(ofAStep("verticalSeparator")).map(backgroundOf), "lines under").toEqual([
        marked,
        quiet,
      ]);
    },
    status: "holds",
  },
  {
    id: "Stepper.statics.members",
    says: "Stepper carries Step and Completed, the components the library exports",
    about: "export StepperStep",
    fixture: three(),
    assert: ({ exports }) => {
      for (const name of ["Step", "Completed"]) {
        expect(Reflect.get(Object(exports["Stepper"]), name), name).toBe(exports[`Stepper${name}`]);
      }
    },
    status: "holds",
  },
  {
    id: "Stepper.theme.active-class",
    says: "a theme's activeClassName is on a step in place of the movement of a press, and not on one that takes no click, and an empty one leaves the movement out",
    about: "every part",
    fixture: unbuilt("OsechiProvider", { theme: { activeClassName: "own-active" } }, [
      unbuilt("Box", {}, [
        unbuilt("Stepper", {}, [
          unbuilt("Stepper.Step", { label: "Open" }),
          unbuilt("Stepper.Step", { label: "Closed", allowStepClick: false }),
        ]),
      ]),
    ]),
    assert: ({ container, update }) => {
      const held = () =>
        [...container.querySelectorAll(".own-active")].map((element) => element.textContent);
      expect(held()).toEqual(["1Open"]);
      const pressed = container.querySelector(".own-active") ?? container;
      update({ theme: { activeClassName: "" } });
      expect(held(), "an empty class").toEqual([]);
      const still = pressed.classList.length;
      update({ theme: {} });
      expect(pressed.classList.length, "the movement adds a class").toBeGreaterThan(still);
    },
    status: "holds",
  },
];

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const partsOfAStep = {
  props: [],
  parts: [
    "root",
    "stepLoader",
    "verticalSeparator",
    "stepWrapper",
    "stepIcon",
    "stepCompletedIcon",
    "stepIconContent",
    "stepBody",
    "stepLabel",
    "stepDescription",
  ],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const everyPart = (props: Props): Fixture =>
  ofSteps(
    { defaultActive: 1, ...props },
    { description: "Description", loading: true, orientation: "vertical" },
    {},
  );

const aStep = ({ ref, ...props }: Props): Fixture =>
  stepper({ defaultActive: 1, orientation: "vertical" }, [
    unbuilt("StepperStep", {
      label: "Label",
      description: "Description",
      loading: true,
      ref,
      ...props,
    }),
    unbuilt("StepperStep", { label: "Next", ...props }),
  ]);

const whole = memberSuite({
  component: "Stepper",
  id: (area) => `Stepper.${area}` as ContractId,
  reference,
  fixture: everyPart,
  statuses,
});

const ofTheStep: readonly MemberEntry[] = [
  ...memberSuite({
    component: "StepperStep",
    id: (area) => `Stepper.step-${area}` as ContractId,
    reference: partsOfAStep,
    fixture: aStep,
    statuses,
  }).map((entry) => onMember("StepperStep", ["StepperStep"], entry)),
  outsideItsRoot("StepperStep", "Stepper.Step", "Stepper", "Stepper.step-context.outside"),
  outsideItsRoot(
    "StepperCompleted",
    "Stepper.Completed",
    "Stepper",
    "Stepper.completed-context.outside",
  ),
];

const stylesOfTheSteps: MemberEntry = {
  id: "Stepper.classes.of-the-steps",
  says: "Stepper: classes, styles and attributes given for step and its parts land on every step, and unstyled takes the look off the steps too",
  about: "every part",
  fixture: three({
    classes: { step: "own-step", stepLabel: "own-label" },
    styles: { stepIcon: { opacity: "0.4" } },
    attributes: { step: { "data-given": "yes" } },
  }),
  assert: ({ root, all, update }) => {
    expect(root.querySelectorAll("button.own-step[data-given=yes]"), "steps").toHaveLength(3);
    expect(root.querySelectorAll(".own-label"), "labels").toHaveLength(3);
    expect(
      all(icon).map((each) => computed(each, "opacity")),
      "icons",
    ).toEqual(["0.4", "0.4", "0.4"]);
    update({ unstyled: true });
    expect(computed(all(icon)[0], "border-top-width"), "unstyled").toBe("0px");
    expect(computed(all(step)[0], "display"), "unstyled step").not.toBe("flex");
  },
  status: "holds",
};

export const stepperSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, ...ofTheStep, stylesOfTheSteps],
};
