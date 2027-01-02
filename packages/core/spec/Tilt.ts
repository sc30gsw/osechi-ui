import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "radius",
    "maxRotate",
    "perspective",
    "transitionDuration",
    "resetTransitionDuration",
    "trackWindow",
    "resetOnLeave",
    "withGlare",
  ],
  parts: ["root", "content", "glare", "layer"],
  variables: ["--tilt-perspective", "--tilt-radius"],
  exports: ["TiltLayer", "Tilt.Layer"],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const members = ["TiltLayer"] as const;

const content = { part: "content" } as const;
const layer = { of: "TiltLayer", part: "root" } as const;

const tilt = (props: Props = {}, layerProps: Props = {}): Fixture =>
  unbuilt("Tilt", { transitionDuration: 0, ...props }, [
    unbuilt("TiltLayer", { w: 200, h: 100, ...layerProps }, "Tea"),
  ]);

const pointAt = (element: Element, across: number, down: number) => {
  const { height, left, top, width } = element.getBoundingClientRect();
  element.dispatchEvent(
    new MouseEvent("mousemove", {
      bubbles: true,
      clientX: left + width * across,
      clientY: top + height * down,
    }),
  );
};

const leave = (element: Element) => element.dispatchEvent(new MouseEvent("mouseleave"));

const matrixOf = (element: Element) => new DOMMatrix(getComputedStyle(element).transform);

const turnOf = ({ at }: Pick<Rendered, "at">) => {
  const { m13, m23 } = matrixOf(at(content));
  const degrees = (sine: number) => Math.round((Math.asin(sine) * 180) / Math.PI) || 0;
  return { up: degrees(m23), right: degrees(-m13) };
};

const shiftOf = ({ at }: Pick<Rendered, "at">) => {
  const { m41, m42 } = matrixOf(at(layer));
  return [Math.round(m41) || 0, Math.round(m42) || 0];
};

const lightOf = ({ at }: Pick<Rendered, "at">) => {
  const light = getComputedStyle(at({ part: "glare" }), "::before");
  const { m41, m42 } = new DOMMatrix(light.transform);
  const share = (moved: number, size: string) =>
    Math.round((moved / Number.parseFloat(size)) * 100) || 0;
  return { right: share(m41, light.width), down: share(m42, light.height) };
};

const flat = { up: 0, right: 0 };

const entries: readonly Entry[] = [
  {
    id: "Tilt.pointer.turns",
    says: "the content turns towards the pointer, by maxRotate at an edge, and lies flat again when it leaves",
    about: "prop maxRotate",
    fixture: tilt({ maxRotate: 20 }),
    assert: async (rendered) => {
      const { root } = rendered;
      expect(turnOf(rendered), "at first").toEqual(flat);
      pointAt(root, 1, 0.5);
      await expect
        .poll(() => turnOf(rendered), { message: "right edge" })
        .toEqual({ ...flat, right: 20 });
      pointAt(root, 0.5, 0);
      await expect
        .poll(() => turnOf(rendered), { message: "top edge" })
        .toEqual({ ...flat, up: 20 });
      leave(root);
      await expect.poll(() => turnOf(rendered), { message: "away" }).toEqual(flat);
    },
    status: "holds",
  },
  {
    id: "Tilt.pointer.stays",
    says: "with resetOnLeave={false} it stays as the pointer left it",
    about: "prop resetOnLeave",
    fixture: tilt({ resetOnLeave: false }),
    assert: async (rendered) => {
      const { root } = rendered;
      pointAt(root, 1, 0.5);
      await expect.poll(() => turnOf(rendered)).toEqual({ ...flat, right: 15 });
      leave(root);
      await new Promise(requestAnimationFrame);
      expect(turnOf(rendered), "after it left").toEqual({ ...flat, right: 15 });
      pointAt(root, 0, 0.5);
      await expect
        .poll(() => turnOf(rendered), { message: "the next move" })
        .toEqual({ ...flat, right: -15 });
    },
    status: "holds",
  },
  {
    id: "Tilt.pointer.whole-page",
    says: "with trackWindow it follows the pointer over the whole page, and turns no more than maxRotate",
    about: "prop trackWindow",
    fixture: tilt({ trackWindow: true }),
    assert: async (rendered) => {
      const { root } = rendered;
      const { height, right, top } = root.getBoundingClientRect();
      expect(root.hasAttribute("data-track-window"), "data-track-window").toBe(true);
      document.body.dispatchEvent(
        new MouseEvent("mousemove", {
          bubbles: true,
          clientX: right + 500,
          clientY: top + height / 2,
        }),
      );
      await expect.poll(() => turnOf(rendered)).toEqual({ ...flat, right: 15 });
    },
    status: "holds",
  },
  {
    id: "Tilt.layer.depth",
    says: "a layer moves towards the pointer by its shift times its depth",
    about: "every part",
    fixture: tilt({}, { depth: 0.5, shift: 40 }),
    assert: async (rendered) => {
      pointAt(rendered.root, 1, 0);
      await expect.poll(() => shiftOf(rendered)).toEqual([20, -20]);
    },
    status: "holds",
  },
  {
    id: "Tilt.duration.follows-and-returns",
    says: "it follows in transitionDuration, and returns in twice that unless resetTransitionDuration says other",
    about: "prop transitionDuration",
    fixture: tilt({ transitionDuration: 100 }),
    assert: async ({ at, root, update }) => {
      const duration = () => computed(at(content), "transition-duration");
      expect(duration(), "flat").toBe("0.2s");
      update({ resetTransitionDuration: 700 });
      expect(duration(), "resetTransitionDuration").toBe("0.7s");
      pointAt(root, 1, 0.5);
      await expect.poll(duration, { message: "turned" }).toBe("0.1s");
    },
    status: "holds",
  },
  {
    id: "Tilt.glare.shown",
    says: "withGlare shows a light over the content that takes no press",
    about: "prop withGlare",
    fixture: tilt(),
    assert: ({ at, parts, root, update }) => {
      expect(parts(), "without it").not.toContain("glare");
      update({ withGlare: true });
      expect(root.hasAttribute("data-glare"), "data-glare").toBe(true);
      expect(computed(at({ part: "glare" }), "pointer-events"), "a press").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Tilt.glare.follows",
    says: "the light moves towards the pointer, by 28% of the content at a corner",
    about: "prop withGlare",
    fixture: tilt({ withGlare: true }),
    assert: async (rendered) => {
      pointAt(rendered.root, 1, 0);
      await expect
        .poll(() => lightOf(rendered), { message: "top right" })
        .toEqual({ right: 28, down: -28 });
      pointAt(rendered.root, 0, 1);
      await expect
        .poll(() => lightOf(rendered), { message: "bottom left" })
        .toEqual({ right: -28, down: 28 });
    },
    status: "holds",
  },
  {
    id: "Tilt.look.radius",
    says: "radius rounds the content",
    about: "prop radius",
    fixture: tilt({ radius: "md" }),
    assert: ({ at }) => {
      expect(computed(at(content), "border-top-left-radius")).toBe("6px");
    },
    status: "holds",
  },
  {
    id: "Tilt.motion.reduced",
    says: "it does not move for a user who asks for reduced motion",
    about: "every part",
    fixture: tilt({ withGlare: true }),
    media: { reducedMotion: true },
    assert: async ({ at, root }) => {
      pointAt(root, 1, 0);
      await expect.poll(() => computed(root, "--tilt-x")).toBe("1");
      expect(computed(at(content), "transform"), "the content").toBe("none");
      expect(computed(at(layer), "transform"), "a layer").toBe("none");
      const light = getComputedStyle(at({ part: "glare" }), "::before");
      expect(light.transform, "the light").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Tilt.perspective.eye",
    says: "perspective is the distance of the eye, a number of pixels or any CSS length",
    about: "prop perspective",
    fixture: tilt({ perspective: "40rem" }),
    assert: ({ root, update }) => {
      expect(computed(root, "perspective"), "a length").toBe("640px");
      update({ perspective: 500 });
      expect(computed(root, "perspective"), "a number").toBe("500px");
      update({ perspective: undefined });
      expect(computed(root, "perspective"), "unless given").toBe("1000px");
    },
    status: "holds",
  },
  {
    id: "Tilt.duration.returns",
    says: "resetTransitionDuration is the time it takes to lie flat again",
    about: "prop resetTransitionDuration",
    fixture: tilt({ resetTransitionDuration: 450 }),
    assert: ({ at }) => {
      expect(computed(at(content), "transition-duration")).toBe("0.45s");
    },
    status: "holds",
  },
  {
    id: "Tilt.variable.tilt-perspective",
    says: "--tilt-perspective is the distance of the eye",
    about: "variable --tilt-perspective",
    fixture: tilt({ style: { "--tilt-perspective": "321px" } }),
    assert: ({ root }) => {
      expect(computed(root, "perspective")).toBe("321px");
    },
    status: "holds",
  },
  {
    id: "Tilt.variable.tilt-radius",
    says: "--tilt-radius is the corners of the content",
    about: "variable --tilt-radius",
    fixture: tilt({ style: { "--tilt-radius": "9px" } }),
    assert: ({ at }) => {
      expect(computed(at(content), "border-top-left-radius")).toBe("9px");
    },
    status: "holds",
  },
  ...(["TiltLayer", "Tilt.Layer"] as const).map((name): Entry => ({
    id: `Tilt.export.${name.replace(".", "-")}` as ContractId,
    says: `${name} is a layer of a Tilt`,
    about: `export ${name}`,
    fixture: unbuilt("Tilt", { transitionDuration: 0 }, [unbuilt(name, { w: 100, h: 100 }, "Tea")]),
    assert: async (rendered) => {
      pointAt(rendered.root, 1, 0.5);
      await expect.poll(() => shiftOf(rendered)).toEqual([20, 0]);
    },
    status: "holds",
  })),
];

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const layerReference = {
  props: ["depth", "shift"],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const layerEntries = [
  ...memberSuite({
    component: "TiltLayer",
    id: (area) => `Tilt.layer-${area}` as ContractId,
    reference: layerReference,
    fixture: (props) => tilt({}, { h: undefined, w: undefined, ...props }),
    statuses,
  }).map((entry) => onMember("TiltLayer", members, entry)),
  outsideItsRoot("TiltLayer", "Tilt.Layer", "Tilt", "Tilt.layer-context.outside"),
];

export const tiltSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...memberSuite({
      component: "Tilt",
      id: (area) => `Tilt.${area}` as ContractId,
      reference,
      fixture: (props) => tilt({ withGlare: true, ...props }),
      statuses,
    }),
    ...layerEntries,
  ],
};
