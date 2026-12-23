import * as fc from "fast-check";
import {
  createRenderEffect,
  createRoot,
  createSignal,
  createTrackedEffect,
  type Setter,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { createEachElementAttachment, createElementAttachment } from "#/src/internal-attachment.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { box } from "#/tests/support/dom.ts";
import { command } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Name = "a" | "b" | "c";
type Model = {
  branches: Map<number, Name[]>;
  alone?: Name;
  aimed?: Name;
  heldByABranch: Set<Name>;
  called: Map<number, Name[]>;
  last?: Name;
  disposed: boolean;
};
type Branch = { dispose: () => void; give: Setter<Name[]> };
type Real = {
  ref: (name: Name) => void;
  aim: (name: Name) => void;
  branches: Map<number, Branch>;
  attached: Set<Name>;
  detached: Name[];
};
type Attachment = typeof createEachElementAttachment;
type Held = { inBranches: Set<Name>; all: Set<Name> };
type Judge = (model: Model, real: Real, held: Held) => void;

const names: Name[] = ["a", "b", "c"];
const name = fc.constantFrom(...names);
const given = fc.array(name, { maxLength: 3 });
const branchId = fc.nat({ max: 2 });
const outside = -1;

function setUp(create: Attachment): Real {
  const elements = new Map(names.map((each) => [each, box(each)]));
  const [target, aim] = createSignal<Name | undefined>(undefined, { equals: false });
  const attached = new Set<Name>();
  const detached: Name[] = [];
  const ref = mount(() => {
    const setter = create<HTMLElement, string>(
      (element) => {
        const each = element.textContent as Name;
        expect(attached, "an attached element is attached again").not.toContain(each);
        attached.add(each);
        return () => {
          attached.delete(each);
          detached.push(each);
        };
      },
      () => "config",
    );
    const give = (each: Name) => setter(elements.get(each) ?? box(each));
    createTrackedEffect(() => {
      const each = target();
      if (each) give(each);
    });
    return give;
  });
  return { ref, aim: (each) => aim(each), branches: new Map(), attached, detached };
}

const commandsJudgedBy = (judge: Judge) => [
  fc.tuple(branchId, given).map(([id, list]) =>
    command<Model, Real>(`branch ${id} gives ${list.join("") || "nothing"}`, (model, real) => {
      model.branches.set(id, list);
      model.called.set(id, list);
      const open = real.branches.get(id);
      if (open) {
        open.give(list);
        return;
      }
      const branch = createRoot((dispose) => {
        const [now, give] = createSignal(list);
        createRenderEffect(
          () => {
            for (const each of now()) real.ref(each);
          },
          () => undefined,
        );
        return { dispose, give };
      });
      real.branches.set(id, branch);
    }),
  ),
  branchId.map((id) =>
    command<Model, Real>(`dispose branch ${id}`, (model, real) => {
      model.branches.delete(id);
      model.called.delete(id);
      real.branches.get(id)?.dispose();
      real.branches.delete(id);
    }),
  ),
  name.map((each) =>
    command<Model, Real>(`call with ${each} outside every branch`, (model, real) => {
      model.alone = each;
      model.called.set(outside, [each]);
      real.ref(each);
    }),
  ),
  name.map((each) =>
    command<Model, Real>(`a tracked effect calls with ${each}`, (model, real) => {
      model.aimed = each;
      model.called.set(outside, [each]);
      real.aim(each);
    }),
  ),
  fc.constant(
    command<Model, Real>("flush", (model, real) => {
      real.detached.length = 0;
      flush();
      if (model.disposed) {
        expect([...real.attached]).toEqual([]);
        return;
      }
      model.alone = model.aimed ?? model.alone;
      if (model.aimed) model.called.set(outside, [model.aimed]);
      model.aimed = undefined;
      const inBranches = new Set([...model.branches.values()].flat());
      judge(model, real, {
        inBranches,
        all: new Set(model.alone ? [...inBranches, model.alone] : inBranches),
      });
      model.heldByABranch = inBranches;
      model.called.clear();
    }),
  ),
];
const disposeOwner = fc.constant(
  command<Model, Real>("dispose the owner", (model, real) => {
    model.disposed = true;
    unmount();
    expect([...real.attached]).toEqual([]);
  }),
);

const everyHeldElement: Judge = (model, real, { inBranches, all }) => {
  const throughout = [...model.heldByABranch].filter((each) => inBranches.has(each));
  expect([...real.attached].toSorted()).toEqual([...all].toSorted());
  expect(real.detached.filter((each) => throughout.includes(each))).toEqual([]);
};

const theLatestHeldElement: Judge = (model, real, { all }) => {
  const [now, ...others] = real.attached;
  const called = [...model.called.values()].flat();
  expect(others).toEqual([]);
  if (called.length > 0) expect(called).toContain(now);
  else expect(now).toBe(model.last && all.has(model.last) ? model.last : undefined);
  model.last = now;
};

async function judged(
  context: Parameters<typeof assertProperty>[0],
  create: Attachment,
  judge: Judge,
): Promise<void> {
  const commands = commandsJudgedBy(judge);
  await assertProperty(
    context,
    fc.property(
      fc.commands([...commands, ...commands, disposeOwner], { maxCommands: 30, size: "max" }),
      (history) => {
        const real = setUp(create);
        fc.modelRun(
          () => ({
            model: {
              branches: new Map(),
              heldByABranch: new Set<Name>(),
              called: new Map(),
              disposed: false,
            },
            real,
          }),
          history,
        );
        for (const { dispose } of real.branches.values()) dispose();
        unmount();
      },
    ),
    { numRuns: 300 },
  );
}

test("after each flush createEachElementAttachment is attached to what the live branches gave last and the latest element given outside every branch, never leaves one that branches hold from one flush to the next, and holds nothing once its owner is disposed", async (context) => {
  await judged(context, createEachElementAttachment, everyHeldElement);
});

test("after each flush createElementAttachment is attached to one element that its ref got since the last flush and a holder still has, or else to the one it had while a holder has it, and to none once its owner is disposed", async (context) => {
  await judged(context, createElementAttachment, theLatestHeldElement);
});
