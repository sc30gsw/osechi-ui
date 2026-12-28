import { expect, vi } from "vite-plus/test";
import {
  breakpointPixels,
  computed,
  computedAs,
  fixture,
  hidden,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "visible",
    "zIndex",
    "loaderProps",
    "loadingLabel",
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
      id: "LoadingOverlay.loading-label.status",
      says: "the root is the one status of the overlay and holds Loading, or loadingLabel, as text that is read and not seen, with unstyled too",
      about: "prop loadingLabel",
      fixture: loading(),
      assert: ({ root, update }) => {
        const said = () => {
          const text = root.firstElementChild;
          if (!(text instanceof HTMLElement)) throw new Error("the overlay holds no text");
          expect(text.getBoundingClientRect().width, "what is seen of it").toBeLessThanOrEqual(1);
          return text.textContent;
        };
        expect(root.getAttribute("role"), "role").toBe("status");
        expect(root.querySelectorAll('[role="status"]').length, "others inside").toBe(0);
        expect(said(), "with none given").toBe("Loading");
        update({ loadingLabel: "Saving your profile" });
        expect(said(), "given").toBe("Saving your profile");
        update({ unstyled: true });
        expect(said(), "unstyled").toBe("Saving your profile");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loading-label.role",
      says: "a role given to LoadingOverlay takes the place of status",
      about: "prop loadingLabel",
      fixture: loading({ role: "alert" }),
      assert: ({ root }) => {
        expect(root.getAttribute("role"), "role").toBe("alert");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loader.name",
      says: "the loader and content in its place have no role or name of their own, and take the ones loaderProps give",
      about: "part loader",
      fixture: loading(),
      assert: async ({ at, axe, update }) => {
        const heard = () => ["role", "aria-label"].map((name) => at(loaderPart).getAttribute(name));
        expect(heard(), "the loader").toEqual(["presentation", null]);
        expect(await axe(), "axe").toEqual([]);
        update({ loaderProps: { children: "Saving" } });
        expect(heard(), "content in its place").toEqual(["presentation", null]);
        update({ loaderProps: { role: "img", "aria-label": "Saving" } });
        expect(heard(), "given").toEqual(["img", "Saving"]);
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
      says: "a colour that overlayProps give as undefined or empty leaves the overlay as it is with none",
      about: "prop overlayProps",
      fixture: loading(),
      assert: ({ at, update }) => {
        const background = () => computed(at(drawnOverlay), "background-color");
        const withNone = background();
        update({ overlayProps: { color: undefined } });
        expect(background(), "an undefined colour").toBe(withNone);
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
    {
      id: "LoadingOverlay.visible.absent",
      says: "nothing is in the document until visible is true, nor once it is false again",
      about: "prop visible",
      fixture: unbuilt("Box", {}, [
        unbuilt("LoadingOverlay", {}),
        unbuilt("LoadingOverlay", { visible: false }),
      ]),
      assert: ({ root }) => {
        expect(root.childElementCount, "elements").toBe(0);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.root.class",
      says: "class lands on the root beside the class of its part",
      about: "every part",
      fixture: loading({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.root.others",
      says: "an attribute LoadingOverlay does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("LoadingOverlay", {
        visible: true,
        "data-given": "given",
        "aria-label": "label",
      }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.root.id",
      says: 'id="spec-loading-overlay" lands on the root',
      about: "every part",
      fixture: loading({ id: "spec-loading-overlay" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-loading-overlay");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "LoadingOverlay.root.ref",
        says: "ref receives the root element",
        about: "every part",
        fixture: unbuilt("LoadingOverlay", {
          visible: true,
          ref: (element: unknown) => (given = element),
        }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies FunctionEntry<typeof reference>;
    })(),
    {
      id: "LoadingOverlay.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: loading({ style: { color: salmon } }),
      assert: ({ root }) => {
        expect(computed(root, "color"), "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: unbuilt("LoadingOverlay", {
        visible: true,
        style: [
          (theme: unknown) => ({
            color: olive,
            "border-top-color": theme === undefined ? "" : olive,
          }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        expect(computed(root, "border-top-color"), "the first function, given the theme").toBe(
          olive,
        );
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "every part",
      fixture: loading(),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("flex"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "every part",
      fixture: loading(),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("flex"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "every part",
      fixture: {
        ...loading({ lightHidden: true }),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("flex");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "every part",
      fixture: {
        ...loading({ darkHidden: true }),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("flex");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "every part",
      fixture: loading({ mod: { test: true, test2: false } }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.classes.object",
      says: "classes given an object puts each class on the part it names",
      about: "every part",
      fixture: loading({
        classes: { root: "test-root", loader: "test-loader", overlay: "test-overlay" },
      }),
      assert: ({ at }) => {
        for (const part of reference.parts) {
          expect(at({ part }).classList, part).toContain(`test-${part}`);
        }
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      about: "every part",
      fixture: loading({ styles: { root: { "font-size": "17px", overflow: "visible" } } }),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "overflow"), "styles.root over the root's own").toBe("visible");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("LoadingOverlay", { visible: true, "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                LoadingOverlay: {
                  styles: (_theme: unknown, props: Record<string, unknown>) => ({
                    root: { "outline-color": String(props["data-test"]) },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "theme styles").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loader.part",
      says: "styles and attributes for the loader part reach the Loader itself, so they change its colour and its name",
      about: "part loader",
      fixture: loading({
        styles: { loader: { "--loader-color": salmon } },
        attributes: { loader: { "aria-label": "Saving" } },
      }),
      assert: ({ at }) => {
        const loader = at(drawnLoader);
        expect(computed(loader, "--loader-color"), "the loader's colour").toBe(salmon);
        expect(loader.getAttribute("aria-label"), "the loader's name").toBe("Saving");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.loader.unstyled",
      says: "unstyled in loaderProps drops the look of the loader and leaves the overlay's",
      about: "prop loaderProps",
      fixture: loading({ loaderProps: { unstyled: true } }),
      assert: ({ at }) => {
        expect(computed(at(drawnLoader), "flex-shrink"), "the loader's look").toBe("1");
        expect(alphaOf(at(drawnOverlay)), "the overlay's look").toBe(0.75);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.part",
      says: "styles for the overlay part take the place of the overlay's own, so a background-color given there is the only one painted",
      about: "part overlay",
      fixture: loading({ styles: { overlay: { "background-color": olive } } }),
      assert: ({ at }) => {
        expect(computed(at(drawnOverlay), "background-color"), "the overlay's background").toBe(
          olive,
        );
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.color-attribute",
      says: "a color in the attributes of the overlay part does not replace the overlay's colour, the surface or the one overlayProps give",
      about: "part overlay",
      fixture: loading({ attributes: { overlay: { color: "red" } } }),
      assert: ({ at, update }) => {
        const overlay = at(drawnOverlay);
        expect(computed(overlay, "background-color"), "with none given").toBe(
          computedAs("background-color", "color-mix(in srgb, oklch(1 0 0) 75%, transparent)"),
        );
        update({ overlayProps: { color: "blue" } });
        expect(computed(overlay, "background-color"), "with one given").toBe(
          computedAs("background-color", "color-mix(in srgb, blue 75%, transparent)"),
        );
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.surface",
      says: "the overlay is the surface colour of the scheme, light or dark",
      about: "part overlay",
      fixture: {
        ...loading(),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ at }) => {
        expect(computed(at(drawnOverlay), "background-color"), "dark").toBe(
          computedAs(
            "background-color",
            "color-mix(in srgb, oklch(0.2103 0.0059 285.89) 75%, transparent)",
          ),
        );
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.opacity-undefined",
      says: "an undefined backgroundOpacity in overlayProps reaches the Overlay, which takes its own default of 0.6",
      about: "prop overlayProps",
      fixture: loading({ overlayProps: { backgroundOpacity: undefined } }),
      assert: ({ at }) => {
        expect(alphaOf(at(drawnOverlay)), "opacity").toBe(0.6);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.overlay.unstyled",
      says: "unstyled in overlayProps does nothing: the overlay takes the unstyled of LoadingOverlay",
      about: "prop overlayProps",
      fixture: loading({ overlayProps: { unstyled: true } }),
      assert: ({ at }) => {
        expect(alphaOf(at(drawnOverlay)), "the overlay's look").toBe(0.75);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.layout.border-box",
      says: "the root's padding counts inside the size it is given",
      about: "part root",
      fixture: loading({ w: 100, h: 60, p: 10 }),
      assert: ({ root }) => {
        expect(root.offsetWidth, "width").toBe(100);
        expect(root.offsetHeight, "height").toBe(60);
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.transition.default",
      says: "with no transitionProps a visible overlay is there at once, and a change fades it in over 150 milliseconds and out over 100",
      about: "prop transitionProps",
      fixture: unbuilt("Box", {}, [unbuilt("LoadingOverlay", { visible: true })]),
      assert: async ({ all, update }) => {
        const shown = () => all({ of: "LoadingOverlay", part: "root" });
        const lasts = () => shown()[0]?.style.transitionDuration;
        expect(
          shown().map((each) => computed(each, "opacity")),
          "at first",
        ).toEqual(["1"]);
        update({ visible: false }, 1);
        await vi.waitFor(() => expect(lasts(), "leaving").toBe("100ms"));
        await vi.waitFor(() => expect(shown(), "once it left").toHaveLength(0));
        update({ visible: true }, 1);
        await vi.waitFor(() => expect(lasts(), "entering").toBe("150ms"));
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.look.corners",
      says: "the overlay takes the round corners of the element it covers",
      about: "every part",
      fixture: unbuilt("Box", { style: { "border-radius": "20px", position: "relative" } }, [
        unbuilt("LoadingOverlay", { visible: true, "data-shown": "" }),
      ]),
      assert: ({ container }) => {
        const shown = container.querySelector<HTMLElement>("[data-shown]");
        if (shown === null) throw new Error("the visible overlay is not in the document");
        expect(computed(shown, "border-top-left-radius"), "the corner").toBe("20px");
        expect(computed(shown, "overflow"), "what it holds").toBe("hidden");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.transition.duration",
      says: "transitionProps with no duration fade the overlay over 250 milliseconds, and with one over it",
      about: "prop transitionProps",
      fixture: loading({ visible: false, transitionProps: { keepMounted: true } }),
      assert: async ({ root, update }) => {
        update({ visible: true });
        await vi.waitFor(() => expect(root.style.transitionProperty, "fade").toBe("opacity"));
        expect(root.style.transitionDuration, "no duration").toBe("250ms");
        update({ transitionProps: { keepMounted: true, duration: 60_000 } });
        expect(root.style.transitionDuration, "a duration").toBe("60000ms");
      },
      status: "holds",
    },
    {
      id: "LoadingOverlay.transition.over-style",
      says: "a fade shows over an opacity that style gives the root",
      about: "prop transitionProps",
      fixture: loading({
        visible: false,
        style: { opacity: 0.5 },
        transitionProps: { keepMounted: true, duration: 60_000 },
      }),
      assert: async ({ root, update }) => {
        update({ visible: true });
        await vi.waitFor(() => expect(root.style.opacity, "the end of the fade").toBe("1"));
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("LoadingOverlay", loading()),
  ],
};
