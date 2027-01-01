import { expect } from "vite-plus/test";
import { variableOf } from "#/spec/button-members.ts";
import { computedAs, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, PropsOf, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "animated",
    "transitionDuration",
    "lightIcon",
    "darkIcon",
    "aria-label",
    "disabled",
    "size",
  ],
  parts: ["root", "icon", "loader"],
  variables: ["--ai-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const name = "Dark mode";

const savesNothing = {
  get: (fallback: "light" | "dark" | "auto") => fallback,
  set: () => undefined,
  clear: () => undefined,
  subscribe: () => undefined,
  unsubscribe: () => undefined,
};

const inScheme = (
  provider: NonNullable<Fixture["provider"]>["props"],
  props: Partial<PropsOf<"ColorSchemeToggle">> = {},
): Fixture => ({
  ...fixture("ColorSchemeToggle", { "aria-label": name, animated: false, ...props }),
  provider: { props: { colorSchemeManager: savesNothing, ...provider } },
});

const untyped = (props: Props): Fixture => ({
  ...unbuilt("ColorSchemeToggle", { "aria-label": name, loading: true, ...props }),
  provider: { props: { colorSchemeManager: savesNothing } },
});

const shownIcon = ({ at }: Pick<Rendered, "at">) =>
  [...at({ part: "icon" }).children]
    .filter((icon) => getComputedStyle(icon).display !== "none")
    .map((icon) => icon.textContent);

const pressed = (root: HTMLElement) => root.getAttribute("aria-pressed");

const seen: string[] = [];

export const colorSchemeToggleSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ColorSchemeToggle",
      reference,
      fixture: untyped,
      statuses: {
        ...sharedStatuses,
        "static classes": "holds",
      },
    }),
    ...rootPromises<typeof reference>("ColorSchemeToggle", untyped),
    {
      id: "ColorSchemeToggle.root.element",
      says: 'the root is a native button with type="button", named by aria-label',
      about: "part root",
      fixture: inScheme({ defaultColorScheme: "light" }),
      assert: ({ root }) => {
        expect(root.localName, "element").toBe("button");
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("aria-label"), "name").toBe(name);
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.press.scheme",
      says: "a press turns the other scheme on, aria-pressed is true only in the dark one, and the name stays",
      about: "prop aria-label",
      fixture: inScheme({ defaultColorScheme: "light" }),
      assert: async ({ root }) => {
        expect(pressed(root), "light").toBe("false");
        root.click();
        await expect.poll(() => pressed(root)).toBe("true");
        expect(root.getAttribute("aria-label"), "name").toBe(name);
        root.click();
        await expect.poll(() => pressed(root)).toBe("false");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.icon.scheme",
      says: "both icons are in the markup, and the one of the scheme that is on is shown",
      about: "prop lightIcon",
      fixture: inScheme({ defaultColorScheme: "light" }, { lightIcon: "Sun", darkIcon: "Moon" }),
      assert: async (rendered) => {
        expect(rendered.at({ part: "icon" }).textContent, "markup").toBe("SunMoon");
        expect(shownIcon(rendered), "light").toEqual(["Sun"]);
        rendered.root.click();
        await expect.poll(() => shownIcon(rendered)).toEqual(["Moon"]);
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.icon.own",
      says: "with no icon given it draws a sun and a moon that assistive technology does not read",
      about: "prop darkIcon",
      fixture: inScheme({ defaultColorScheme: "light" }),
      assert: ({ at }) => {
        const drawn = [...at({ part: "icon" }).querySelectorAll("svg")];
        expect(drawn.map((icon) => icon.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.disabled.forced",
      says: "it is disabled while the provider forces a scheme, and it shows that scheme",
      about: "prop disabled",
      fixture: inScheme({ forceColorScheme: "dark" }, { disabled: false }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        expect(pressed(root), "the forced scheme").toBe("true");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.disabled.given",
      says: "a disabled one changes nothing",
      about: "prop disabled",
      fixture: inScheme({ defaultColorScheme: "light" }, { disabled: true }),
      assert: ({ root }) => {
        root.click();
        expect(pressed(root)).toBe("false");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.events.click",
      says: "onClick runs before the change, and a handler that prevents the default keeps the scheme",
      about: "every part",
      fixture: inScheme(
        { defaultColorScheme: "light" },
        {
          onClick: (event) => {
            seen.push(String(pressed(event.currentTarget)));
            if (seen.length === 1) event.preventDefault();
          },
        },
      ),
      assert: async ({ root }) => {
        seen.length = 0;
        root.click();
        root.click();
        await expect.poll(() => pressed(root)).toBe("true");
        expect(seen, "what each handler saw").toEqual(["false", "false"]);
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.animated.reduced-motion",
      says: "a user who prefers reduced motion gets the new scheme at once, with no view transition",
      about: "prop animated",
      fixture: inScheme({ defaultColorScheme: "light" }, { animated: true }),
      media: { reducedMotion: true },
      assert: async ({ root }) => {
        root.click();
        expect(document.activeViewTransition ?? null, "no view transition").toBeNull();
        await expect.poll(() => pressed(root)).toBe("true");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.transitionDuration.zero",
      says: "with transitionDuration 0 the scheme changes at once, with no view transition",
      about: "prop transitionDuration",
      fixture: inScheme({ defaultColorScheme: "light" }, { animated: true, transitionDuration: 0 }),
      assert: async ({ root }) => {
        root.click();
        expect(document.activeViewTransition ?? null, "no view transition").toBeNull();
        await expect.poll(() => pressed(root)).toBe("true");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.size.button",
      says: "size reaches the button: a number is its width and its height in pixels",
      about: "prop size",
      fixture: inScheme({ defaultColorScheme: "light" }, { size: 52 }),
      assert: ({ root }) => {
        const { width, height } = root.getBoundingClientRect();
        expect([width, height]).toEqual([52, 52]);
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.size.variable",
      says: "size gives --ai-size on the root, which is the width of the button",
      about: "variable --ai-size",
      fixture: inScheme({ defaultColorScheme: "light" }, { size: 52 }),
      assert: ({ root }) => {
        expect(computedAs("width", variableOf(root, "--ai-size"))).toBe("52px");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeToggle.accessibility.axe",
      says: "it has no accessibility violation in either scheme",
      about: "every part",
      fixture: inScheme({ defaultColorScheme: "light" }),
      assert: async ({ root, axe }) => {
        expect(await axe(), "light").toEqual([]);
        root.click();
        await expect.poll(() => pressed(root)).toBe("true");
        expect(await axe(), "dark").toEqual([]);
      },
      status: "holds",
    },
  ],
};
