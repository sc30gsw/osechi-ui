import { expect, vi } from "vite-plus/test";
import { computed, computedAs, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "visible",
    "zIndex",
    "loaderProps",
    "overlayProps",
    "transitionProps",
    "onEnter",
    "onEntered",
    "onExit",
    "onExited",
  ],
  parts: ["root", "loader", "overlay"],
  variables: ["--lo-z-index"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { salmon, olive } = testColours;
const {
  renderRoot: _renderRoot,
  "static classes": _staticClasses,
  ...sharedStatuses
} = layoutStatuses;

const loading = (props: PropsOf<"LoadingOverlay"> = {}) =>
  fixture("LoadingOverlay", { visible: true, ...props });

const overlayPart = { part: "overlay" } as const;
const loaderPart = { part: "loader" } as const;

const calls: string[] = [];

const callbacks = ["onEnter", "onEntered", "onExit", "onExited"] as const;

const drawnLoader = { of: "Loader", part: "root" } as const;
const drawnOverlay = { of: "Overlay", part: "root" } as const;

const alphaOf = (element: Element) =>
  Number(/[\d.]+(?=\)$)/.exec(computed(element, "background-color"))?.[0]);

export const loadingOverlaySpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "LoadingOverlay",
      reference,
      fixture: (props: Props) => unbuilt("LoadingOverlay", { visible: true, ...props }),
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    {
      id: "LoadingOverlay.visible.shows",
      says: "the overlay and its loader show only while visible is true",
      about: "prop visible",
      fixture: loading({ transitionProps: { duration: 0, keepMounted: true } }),
      assert: ({ root, update }) => {
        expect(computed(root, "display"), "visible").toBe("flex");
        update({ visible: false });
        expect(computed(root, "display"), "visible={false}").toBe("none");
        update({ visible: undefined });
        expect(computed(root, "display"), "no visible").toBe("none");
        update({ visible: true });
        expect(computed(root, "display"), "visible again").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.layout.covers",
      says: "the root covers its positioned parent, clips what leaves it and holds the loader in the middle",
      about: "part root",
      fixture: loading(),
      assert: ({ root, at }) => {
        const parent = root.offsetParent ?? document.documentElement;
        expect(computed(root, "position"), "position").toBe("absolute");
        expect(root.offsetWidth, "width").toBe(parent.clientWidth);
        expect(computed(root, "overflow"), "overflow").toBe("hidden");
        const outer = root.getBoundingClientRect();
        const loader = at(loaderPart).getBoundingClientRect();
        expect(loader.left + loader.width / 2, "the loader's middle").toBeCloseTo(
          outer.left + outer.width / 2,
          0,
        );
        expect(loader.top + loader.height / 2, "the loader's middle down").toBeCloseTo(
          outer.top + outer.height / 2,
          0,
        );
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loader.name",
      says: "the loader is a status named Loading",
      about: "part loader",
      fixture: loading(),
      assert: ({ at }) => {
        const loader = at(drawnLoader);
        expect(loader.getAttribute("role"), "role").toBe("status");
        expect(loader.getAttribute("aria-label"), "name").toBe("Loading");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.z-index.default",
      says: "the root and the overlay are at 400 and the loader is one above them",
      about: "variable --lo-z-index",
      fixture: loading(),
      assert: ({ root, at }) => {
        expect(computed(root, "z-index"), "root").toBe("400");
        expect(computed(at(overlayPart), "z-index"), "overlay").toBe("400");
        expect(computed(at(loaderPart), "z-index"), "loader").toBe("401");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.z-index.value",
      says: "zIndex moves the root, the overlay and the loader, 0 included, and a zIndex in overlayProps does not move the overlay",
      about: "prop zIndex",
      fixture: loading({ zIndex: 10, overlayProps: { zIndex: 999 } }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "z-index"), "root").toBe("10");
        expect(computed(at(overlayPart), "z-index"), "overlay").toBe("10");
        expect(computed(at(loaderPart), "z-index"), "loader").toBe("11");
        update({ zIndex: 0 });
        expect(computed(root, "z-index"), "0").toBe("0");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loader.props",
      says: "loaderProps reach the loader, and their class and style join its own",
      about: "prop loaderProps",
      fixture: loading({
        loaderProps: {
          type: "dots",
          size: 40,
          class: "given-loader",
          style: { "outline-color": salmon },
        },
      }),
      assert: ({ at }) => {
        const loader = at(drawnLoader);
        expect(loader.dataset.type, "type").toBe("dots");
        expect(computed(loader, "width"), "size").toBe("40px");
        expect(loader.classList, "the given class").toContain("given-loader");
        expect(computed(loader, "outline-color"), "the given style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loader.children",
      says: "the children of loaderProps replace the loader's drawing and stay over the overlay",
      about: "prop loaderProps",
      fixture: loading({ loaderProps: { children: "Saving" } }),
      assert: ({ at }) => {
        expect(at(loaderPart).textContent, "content").toBe("Saving");
        expect(at(loaderPart).querySelector("svg"), "drawing").toBeNull();
        expect(computed(at(loaderPart), "z-index"), "z-index").toBe("401");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.default",
      says: "the overlay is at an opacity of 0.75",
      about: "part overlay",
      fixture: loading(),
      assert: ({ at }) => {
        expect(alphaOf(at(drawnOverlay)), "opacity").toBe(0.75);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.props",
      says: "overlayProps reach the overlay and leave its opacity at 0.75 unless they give one, and their class and style join its own",
      about: "prop overlayProps",
      fixture: loading({
        overlayProps: {
          color: olive,
          radius: 12,
          blur: 2,
          class: "given-overlay",
          style: { "outline-color": salmon },
        },
      }),
      assert: ({ at, update }) => {
        const overlay = at(drawnOverlay);
        expect(computed(overlay, "background-color"), "colour").toBe(
          computedAs("background-color", `color-mix(in srgb, ${olive} 75%, transparent)`),
        );
        expect(computed(overlay, "border-top-left-radius"), "radius").toBe("12px");
        expect(computed(overlay, "backdrop-filter"), "blur").toBe("blur(2px)");
        expect(overlay.classList, "the given class").toContain("given-overlay");
        expect(computed(overlay, "outline-color"), "the given style").toBe(salmon);
        update({ overlayProps: { backgroundOpacity: 0.25 } });
        expect(alphaOf(at(drawnOverlay)), "a given opacity").toBe(0.25);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.props-not-given",
      says: "a colour or an opacity that overlayProps give as undefined leaves the overlay as it is with none, and so does an empty colour",
      about: "prop overlayProps",
      fixture: loading(),
      assert: ({ at, update }) => {
        const background = () => computed(at(drawnOverlay), "background-color");
        const withNone = background();
        update({ overlayProps: { color: undefined } });
        expect(background(), "an undefined colour").toBe(withNone);
        update({ overlayProps: { backgroundOpacity: undefined } });
        expect(background(), "an undefined opacity").toBe(withNone);
        update({ overlayProps: { color: "" } });
        expect(background(), "an empty colour").toBe(withNone);
        update({ overlayProps: { backgroundOpacity: 0 } });
        expect(alphaOf(at(drawnOverlay)), "an opacity of 0").toBe(0);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.transition.keep-mounted",
      says: "keepMounted in transitionProps keeps the hidden overlay in the document with display: none",
      about: "prop transitionProps",
      fixture: loading({ visible: false, transitionProps: { duration: 0, keepMounted: true } }),
      assert: ({ root, update }) => {
        expect(computed(root, "display"), "hidden").toBe("none");
        update({ visible: true });
        expect(computed(root, "display"), "visible").toBe("flex");
      },
      status: "holds",
    },
    ...callbacks.map((name): FunctionEntry<typeof reference> => ({
      id: `LoadingOverlay.callbacks.${name}`,
      says: `${name} runs once as visible changes, in the order enter, entered, exit, exited`,
      about: `prop ${name}`,
      fixture: loading({
        visible: false,
        transitionProps: { duration: 0, keepMounted: true },
        onEnter: () => calls.push("onEnter"),
        onEntered: () => calls.push("onEntered"),
        onExit: () => calls.push("onExit"),
        onExited: () => calls.push("onExited"),
      }),
      assert: async ({ update }) => {
        calls.length = 0;
        update({ visible: true });
        await vi.waitFor(() => expect(calls, "shown").toEqual(["onEnter", "onEntered"]));
        update({ visible: false });
        await vi.waitFor(() =>
          expect(calls, "hidden").toEqual(["onEnter", "onEntered", "onExit", "onExited"]),
        );
        expect(calls.filter((call) => call === name)).toEqual([name]);
      },
      status: "holds",
    })),
    {
      id: "LoadingOverlay.unstyled.parts",
      says: "unstyled drops the look of the root, the loader and the overlay and keeps their stable classes",
      about: "every part",
      fixture: loading({ unstyled: true }),
      assert: ({ root, at, classOf }) => {
        expect(computed(root, "position"), "root position").toBe("static");
        expect(computed(at(loaderPart), "position"), "loader position").toBe("static");
        expect(alphaOf(at(drawnOverlay)), "overlay background").toBe(0);
        for (const part of reference.parts) {
          expect(at({ part }).classList, part).toContain(classOf({ part }));
        }
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("LoadingOverlay", loading()),
  ],
};
