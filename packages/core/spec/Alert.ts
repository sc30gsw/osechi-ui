import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  fixture,
  paletteNames,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "radius",
    "color",
    "variant",
    "autoContrast",
    "title",
    "icon",
    "withCloseButton",
    "onClose",
    "closeButtonLabel",
    "closeButtonProps",
    "size",
  ],
  parts: ["root", "wrapper", "icon", "body", "title", "label", "message", "closeButton"],
  variables: [
    "--alert-radius",
    "--alert-bg",
    "--alert-color",
    "--alert-bd",
    "--alert-padding",
    "--alert-fz",
    "--alert-icon-size",
    "--alert-gap",
    "--alert-close-size",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type AlertEntry = FunctionEntry<typeof reference>;

const message = "Your card was declined.";

const full = (props: Props = {}) =>
  unbuilt(
    "Alert",
    { title: "Payment failed", icon: "!", withCloseButton: true, ...props },
    message,
  );

const { salmon, olive } = testColours;

const partOf = (root: HTMLElement, part: string) => {
  const found = root.querySelector<HTMLElement>(`.osechi-Alert-${part}`);
  if (found === null) throw new Error(`the Alert renders no ${part}`);
  return found;
};

const shows = (root: HTMLElement, part: string) =>
  root.querySelector(`.osechi-Alert-${part}`) !== null;

const lengthsBySize = {
  xs: { padding: "8px 10px", gap: "12px", text: "12px", icon: "20px", closeButton: "18px" },
  sm: { padding: "10px 12px", gap: "14px", text: "14px", icon: "22px", closeButton: "20px" },
  md: { padding: "12px 16px", gap: "16px", text: "14px", icon: "24px", closeButton: "22px" },
  lg: { padding: "16px 20px", gap: "18px", text: "16px", icon: "28px", closeButton: "28px" },
  xl: { padding: "20px 24px", gap: "20px", text: "18px", icon: "32px", closeButton: "34px" },
};

const lengthsOf = (root: HTMLElement) => ({
  padding: `${computed(root, "padding-top")} ${computed(root, "padding-inline-start")}`,
  gap: computed(partOf(root, "wrapper"), "column-gap"),
  text: computed(partOf(root, "message"), "font-size"),
  icon: computed(partOf(root, "icon"), "width"),
  closeButton: computed(partOf(root, "closeButton"), "width"),
});

const nothing = [undefined, null, false, ""];

export const alertSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Alert",
      reference,
      fixture: full,
      statuses: { ...layoutStatuses, variant: "Button 3", "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Alert", full).filter(({ id }) => id !== "Alert.root.others"),
    {
      id: "Alert.root.others",
      says: "an attribute Alert does not read, such as data-given or lang, lands on the root",
      about: "every part",
      fixture: full({ "data-given": "given", lang: "en" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("lang"), "lang").toBe("en");
      },
      status: "holds",
    },
    {
      id: "Alert.role.default",
      says: 'the root is a div with role="alert", and a role it is given takes its place',
      about: "every part",
      fixture: full(),
      assert: ({ root, update }) => {
        expect(root.localName, "element").toBe("div");
        expect(root.getAttribute("role"), "role").toBe("alert");
        update({ role: "status" });
        expect(root.getAttribute("role"), "given role").toBe("status");
        update({ role: undefined });
        expect(root.getAttribute("role"), "role of undefined").toBe("alert");
      },
      status: "holds",
    },
    {
      id: "Alert.ids.given",
      says: "an id names the root, the title takes <id>-title and the message <id>-body, and the root is labelled by the one and described by the other, unless it is given an aria-labelledby or an aria-describedby",
      about: "every part",
      fixture: full({ id: "spec-alert" }),
      assert: ({ root, update }) => {
        expect(root.id, "root").toBe("spec-alert");
        expect(partOf(root, "label").id, "title").toBe("spec-alert-title");
        expect(partOf(root, "message").id, "message").toBe("spec-alert-body");
        expect(root.getAttribute("aria-labelledby"), "aria-labelledby").toBe("spec-alert-title");
        expect(root.getAttribute("aria-describedby"), "aria-describedby").toBe("spec-alert-body");
        update({ "aria-labelledby": "own-label", "aria-describedby": "own-description" });
        expect(root.getAttribute("aria-labelledby"), "given label").toBe("own-label");
        expect(root.getAttribute("aria-describedby"), "given description").toBe("own-description");
      },
      status: "holds",
    },
    {
      id: "Alert.ids.generated",
      says: "with no id, or an empty one, the root, the title and the message take ids generated from one another, and two alerts share none",
      about: "every part",
      fixture: unbuilt("Box", {}, [full(), full({ id: "" })]),
      assert: ({ container }) => {
        const roots = [...container.querySelectorAll<HTMLElement>('[role="alert"]')];
        expect(roots.length, "alerts").toBe(2);
        for (const root of roots) {
          expect(root.id, "id").not.toBe("");
          expect(root.getAttribute("aria-labelledby"), "label").toBe(`${root.id}-title`);
          expect(root.getAttribute("aria-describedby"), "description").toBe(`${root.id}-body`);
          expect(partOf(root, "label").id, "title").toBe(`${root.id}-title`);
          expect(partOf(root, "message").id, "message").toBe(`${root.id}-body`);
        }
        expect(new Set(roots.map(({ id }) => id)).size, "ids").toBe(2);
      },
      status: "holds",
    },
    {
      id: "Alert.title.shown",
      says: "a title shows in the label inside the title part and is no title attribute; without one, or for one that renders nothing, there is no title part and no aria-labelledby",
      about: "prop title",
      fixture: full(),
      assert: ({ root, update }) => {
        const { parentElement } = partOf(root, "label");
        expect(parentElement, "the label's parent").toBe(partOf(root, "title"));
        expect(partOf(root, "label").textContent, "title").toBe("Payment failed");
        expect(root.hasAttribute("title"), "title attribute").toBe(false);
        for (const title of nothing) {
          update({ title });
          expect(shows(root, "title"), `title ${JSON.stringify(title)}`).toBe(false);
          expect(root.hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
        }
        update({ title: 0 });
        expect(partOf(root, "label").textContent, "a title of 0").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Alert.message.shown",
      says: "children show in the message part, which carries the variant; without them, or for children that render nothing, there is no message part and no aria-describedby",
      about: "every part",
      fixture: unbuilt("Alert", { title: "Payment failed", variant: "outline", children: message }),
      assert: ({ root, update }) => {
        expect(partOf(root, "message").textContent, "message").toBe(message);
        expect(partOf(root, "message").getAttribute("data-variant"), "variant").toBe("outline");
        for (const children of nothing) {
          update({ children });
          expect(shows(root, "message"), `children ${JSON.stringify(children)}`).toBe(false);
          expect(root.hasAttribute("aria-describedby"), "aria-describedby").toBe(false);
        }
      },
      status: "holds",
    },
    {
      id: "Alert.message.none",
      says: "an Alert with only a title has no message part and no aria-describedby",
      about: "every part",
      fixture: fixture("Alert", { title: "Saved" }),
      assert: ({ root }) => {
        expect(shows(root, "message"), "message").toBe(false);
        expect(root.hasAttribute("aria-describedby"), "aria-describedby").toBe(false);
        expect(shows(root, "icon"), "icon").toBe(false);
        expect(shows(root, "closeButton"), "close button").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Alert.size.steps",
      says: "each size from xs to xl sets the padding, the gap, the text, the icon and the close button, md is the look with no size, and the root writes the size it is given in data-size",
      about: "prop size",
      fixture: full(),
      assert: ({ root, update }) => {
        expect(lengthsOf(root), "no size").toEqual(lengthsBySize.md);
        expect(root.hasAttribute("data-size"), "data-size with no size").toBe(false);
        for (const [size, lengths] of Object.entries(lengthsBySize)) {
          update({ size });
          expect(lengthsOf(root), size).toEqual(lengths);
          expect(computed(partOf(root, "title"), "font-size"), `${size} title`).toBe(lengths.text);
          expect(root.getAttribute("data-size"), size).toBe(size);
        }
      },
      status: "holds",
    },
    ...(
      [
        ["--alert-padding", "padding", "5px 7px"],
        ["--alert-gap", "gap", "5px"],
        ["--alert-fz", "text", "15px"],
        ["--alert-icon-size", "icon", "30px"],
        ["--alert-close-size", "closeButton", "30px"],
      ] as const
    ).map(([variable, length, given]): AlertEntry => ({
      id: `Alert.variables.${length === "closeButton" ? "close-size" : length}`,
      says: `${variable} given in style replaces the length of the size, and changes no other`,
      about: `variable ${variable}`,
      fixture: full({ size: "lg", style: { [variable]: given } }),
      assert: ({ root }) => {
        expect(lengthsOf(root)).toEqual({ ...lengthsBySize.lg, [length]: given });
      },
      status: "holds",
    })),
    {
      id: "Alert.icon.shown",
      says: "an icon shows before the body in the wrapper, hidden from assistive technology, and one that renders nothing leaves no icon part",
      about: "prop icon",
      fixture: full(),
      assert: ({ root, update }) => {
        expect(partOf(root, "icon").textContent, "icon").toBe("!");
        expect(partOf(root, "icon").getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        expect(partOf(root, "icon").nextElementSibling, "after the icon").toBe(
          partOf(root, "body"),
        );
        for (const icon of nothing) {
          update({ icon });
          expect(shows(root, "icon"), `icon ${JSON.stringify(icon)}`).toBe(false);
        }
      },
      status: "holds",
    },
    {
      id: "Alert.close-button.shown",
      says: "withCloseButton shows a transparent close button after the body and writes data-with-close-button on the title; it is off unless given",
      about: "prop withCloseButton",
      fixture: full(),
      assert: ({ root, update }) => {
        const button = partOf(root, "closeButton");
        expect(button.localName, "element").toBe("button");
        expect(button.getAttribute("type"), "type").toBe("button");
        expect(button.getAttribute("data-variant"), "variant").toBe("transparent");
        expect(button.previousElementSibling, "before it").toBe(partOf(root, "body"));
        expect(partOf(root, "title").hasAttribute("data-with-close-button"), "title").toBe(true);
        for (const withCloseButton of [false, undefined]) {
          update({ withCloseButton });
          expect(shows(root, "closeButton"), "close button").toBe(false);
          expect(partOf(root, "title").hasAttribute("data-with-close-button"), "title").toBe(false);
        }
      },
      status: "holds",
    },
    {
      id: "Alert.close-button.label",
      says: 'closeButtonLabel names the close button, which is named "Close" without one or with a blank one',
      about: "prop closeButtonLabel",
      fixture: full({ closeButtonLabel: "Dismiss" }),
      assert: ({ root, update }) => {
        const label = () => partOf(root, "closeButton").getAttribute("aria-label");
        expect(label(), "given").toBe("Dismiss");
        for (const closeButtonLabel of [undefined, "", " "]) {
          update({ closeButtonLabel });
          expect(label(), `label ${JSON.stringify(closeButtonLabel)}`).toBe("Close");
        }
      },
      status: "holds",
    },
    (() => {
      const calls: unknown[][] = [];
      return {
        id: "Alert.close-button.on-close",
        says: "a press on the close button calls the current onClose once, with nothing, and leaves the alert on the page; a press elsewhere calls nothing",
        about: "prop onClose",
        fixture: full({ onClose: () => calls.push(["stale"]) }),
        assert: ({ root, update }) => {
          calls.length = 0;
          update({ onClose: (...given: unknown[]) => calls.push(given) });
          root.click();
          partOf(root, "message").click();
          expect(calls, "calls after a press elsewhere").toEqual([]);
          partOf(root, "closeButton").click();
          expect(calls, "calls").toEqual([[]]);
          expect(root.isConnected, "on the page").toBe(true);
          update({ onClose: undefined });
          partOf(root, "closeButton").click();
          expect(calls.length, "calls with no onClose").toBe(1);
        },
        status: "holds",
      } satisfies AlertEntry;
    })(),
    {
      id: "Alert.close-button.props",
      says: "closeButtonProps reach the close button over what the alert gives it, a size and a name over closeButtonLabel included, their class and style join its own, and a blank name leaves it the alert's",
      about: "prop closeButtonProps",
      fixture: full({
        closeButtonLabel: "Dismiss",
        classes: { closeButton: "from-classes" },
        styles: { closeButton: { "outline-color": salmon } },
        closeButtonProps: {
          "aria-label": "Forget the payment",
          "data-given": "given",
          class: "given-class",
          icon: "x",
          radius: "sm",
          size: 40,
          style: { "text-decoration-color": olive },
          variant: "subtle",
        },
      }),
      assert: ({ root, update }) => {
        const button = partOf(root, "closeButton");
        expect(button.getAttribute("aria-label"), "name").toBe("Forget the payment");
        expect(button.getAttribute("data-given"), "data-given").toBe("given");
        expect(button.getAttribute("data-variant"), "variant").toBe("subtle");
        expect(button.textContent, "icon").toBe("x");
        expect(button.classList).toContain("from-classes");
        expect(button.classList).toContain("given-class");
        expect(computed(button, "width"), "size").toBe("40px");
        expect(computed(button, "border-top-left-radius"), "radius").toBe("4px");
        expect(computed(button, "outline-color"), "styles.closeButton").toBe(salmon);
        expect(computed(button, "text-decoration-color"), "style").toBe(olive);
        update({ closeButtonProps: { "aria-label": " " } });
        expect(button.getAttribute("aria-label"), "a blank name").toBe("Dismiss");
        for (const blank of [undefined, null, " "]) {
          update({ closeButtonLabel: undefined, closeButtonProps: { "aria-label": blank } });
          expect(button.getAttribute("aria-label"), `${blank}, with no label`).toBe("Close");
        }
        expect(button.getAttribute("data-variant"), "no variant").toBe("transparent");
        expect(computed(button, "width"), "no size").toBe("22px");
      },
      status: "holds",
    },
    (() => {
      const calls: string[] = [];
      return {
        id: "Alert.close-button.on-click",
        says: "a press calls the onClick of closeButtonProps with the event, then onClose, and a disabled close button calls neither",
        about: "prop closeButtonProps",
        fixture: full({
          onClose: () => calls.push("onClose"),
          closeButtonProps: { onClick: (event: Event) => calls.push(event.type) },
        }),
        assert: ({ root, update }) => {
          calls.length = 0;
          partOf(root, "closeButton").click();
          expect(calls, "calls").toEqual(["click", "onClose"]);
          update({ closeButtonProps: { disabled: true } });
          partOf(root, "closeButton").click();
          expect(calls.length, "calls while disabled").toBe(2);
        },
        status: "holds",
      } satisfies AlertEntry;
    })(),
    {
      id: "Alert.close-button.unstyled",
      says: "unstyled takes the look off the close button too",
      about: "every part",
      fixture: full({ unstyled: true }),
      assert: ({ root }) => {
        expect(partOf(root, "closeButton").className, "classes").toBe(
          "osechi-CloseButton-root osechi-Alert-closeButton",
        );
      },
      status: "holds",
    },
    {
      id: "Alert.radius.scale",
      says: "each radius from xs to xl gives the root that step of the radius scale, and a length is taken as it is",
      about: "prop radius",
      fixture: full(),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), radius).toBe(length);
        }
        update({ radius: 11 });
        expect(computed(root, "border-top-left-radius"), "11").toBe("11px");
      },
      status: "holds",
    },
    {
      id: "Alert.radius.variable",
      says: "--alert-radius sets the corners, which are 24px round without it",
      about: "variable --alert-radius",
      fixture: full({ vars: () => ({ root: { "--alert-radius": "9px" } }) }),
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-left-radius"), "corner").toBe("9px");
        update({ vars: undefined });
        expect(computed(root, "border-top-left-radius"), "the default").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "Alert.color.palettes",
      says: "color takes a palette by name, a palette's shade or a CSS colour, and an alert with no color and no variant is a light one of the primary palette",
      about: "prop color",
      fixture: full(),
      assert: ({ root, update }) => {
        const paint = () => [computed(root, "background-color"), computed(root, "color")];
        const unset = paint();
        update({ variant: "light", color: "primary" });
        expect(paint(), "light and primary").toEqual(unset);
        update({ variant: "filled", color: olive });
        expect(paint()[0], "a CSS colour").toBe(olive);
        const painted = paletteNames.map((color) => {
          update({ color });
          return paint()[0];
        });
        expect(new Set(painted).size, "a colour for each palette").toBe(paletteNames.length);
        update({ color: "red" });
        const red = paint()[0];
        update({ color: "red.8" });
        expect(paint()[0], "a shade").not.toBe(red);
      },
      status: "holds",
    },
    ...(["light", "dark"] as const).map((scheme): AlertEntry => ({
      id: `Alert.color.primary-shade-${scheme}`,
      says: `in the ${scheme} scheme a filled alert with no color takes the theme's primary palette at the primaryShade for that scheme, as color="primary" does`,
      about: "prop color",
      fixture: {
        ...full({ variant: "filled" }),
        provider: {
          unbuilt: {
            theme: {
              primaryColor: "brand",
              primaryShade: scheme === "light" ? { light: 3, dark: 8 } : { light: 8, dark: 3 },
              colors: {
                brand: Array.from({ length: 10 }, (_, shade) => (shade === 3 ? olive : salmon)),
              },
            },
            defaultColorScheme: scheme,
          },
        },
      },
      assert: ({ root, update }) => {
        const look = () => [computed(root, "background-color"), computed(root, "color")];
        const byDefault = look();
        expect(byDefault[0], "with no color").toBe(olive);
        update({ color: "primary" });
        expect(look(), 'color="primary"').toEqual(byDefault);
      },
      status: "holds",
    })),
    {
      id: "Alert.variant.colours",
      says: "each variant is written on the root and the message, and the title and the close button take the root's colour, as the message of a filled alert does",
      about: "prop variant",
      fixture: full({ color: "grape" }),
      assert: ({ root, update }) => {
        for (const variant of ["light", "filled", "outline", "default", "transparent", "white"]) {
          update({ variant });
          const color = computed(root, "color");
          expect(root.getAttribute("data-variant"), "root").toBe(variant);
          expect(partOf(root, "message").getAttribute("data-variant"), "message").toBe(variant);
          expect(computed(partOf(root, "label"), "color"), `${variant} title`).toBe(color);
          expect(computed(partOf(root, "closeButton"), "color"), `${variant} button`).toBe(color);
          if (variant === "filled") {
            expect(computed(partOf(root, "message"), "color"), "filled message").toBe(color);
          }
        }
        update({ variant: undefined });
        expect(root.getAttribute("data-variant"), "no variant").toBe("light");
      },
      status: "holds",
    },
    {
      id: "Alert.auto-contrast.filled",
      says: "a filled alert takes the text that contrasts with its colour, and white under autoContrast={false}",
      about: "prop autoContrast",
      fixture: full({ variant: "filled", color: "#ffec99" }),
      assert: ({ root, update }) => {
        const text = () => computed(partOf(root, "message"), "color");
        const [black, white] = ["black", "white"].map((name) => computedAs("color", name));
        const given = text();
        expect(given, "autoContrast unset").not.toBe(white);
        update({ autoContrast: false });
        expect(text(), "autoContrast off").toBe(white);
        update({ autoContrast: true, color: "yellow.2" });
        expect([given, black], "autoContrast on").toContain(text());
      },
      status: "holds",
    },
    {
      id: "Alert.variables.background",
      says: "--alert-bg given in style or styles paints the root",
      about: "variable --alert-bg",
      fixture: full({ style: { "--alert-bg": olive } }),
      assert: ({ root, update }) => {
        expect(computed(root, "background-color"), "style").toBe(olive);
        update({ style: undefined, styles: { root: { "--alert-bg": salmon } } });
        expect(computed(root, "background-color"), "styles").toBe(salmon);
        update({ styles: undefined, vars: () => ({ root: { "--alert-bg": olive } }) });
        expect(computed(root, "background-color"), "vars").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Alert.variables.color",
      says: "--alert-color given in style colours the title and the close button",
      about: "variable --alert-color",
      fixture: full({ style: { "--alert-color": olive } }),
      assert: ({ root }) => {
        expect(computed(partOf(root, "label"), "color"), "title").toBe(olive);
        expect(computed(partOf(root, "closeButton"), "color"), "close button").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Alert.close-button.text-color",
      says: "the close button follows a text colour given to the alert, as the title does",
      about: "part closeButton",
      fixture: full({ variant: "default", style: { color: olive } }),
      assert: ({ root }) => {
        expect(computed(partOf(root, "label"), "color"), "title").toBe(olive);
        expect(computed(partOf(root, "closeButton"), "color"), "close button").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Alert.close-button.over-the-wrapper",
      says: "at rest the close button shows the wrapper behind it and paints no background of its own",
      about: "part closeButton",
      fixture: full({ styles: { wrapper: { "background-color": olive } } }),
      assert: ({ root }) => {
        expect(computed(partOf(root, "wrapper"), "background-color"), "wrapper").toBe(olive);
        expect(computed(partOf(root, "closeButton"), "background-color"), "close button").toBe(
          "rgba(0, 0, 0, 0)",
        );
      },
      status: "holds",
    },
    {
      id: "Alert.variables.border",
      says: "--alert-bd given in style is the whole border",
      about: "variable --alert-bd",
      fixture: full({ style: { "--alert-bd": `3px dashed ${olive}` } }),
      assert: ({ root }) => {
        for (const side of ["top", "right", "bottom", "left"]) {
          expect(computed(root, `border-${side}-width`), side).toBe("3px");
          expect(computed(root, `border-${side}-style`), side).toBe("dashed");
          expect(computed(root, `border-${side}-color`), side).toBe(olive);
        }
      },
      status: "holds",
    },
    {
      id: "Alert.layout.long-text",
      says: "a word longer than the alert is cut with an ellipsis in the title and the message, and leaves the icon and the close button inside, at their own widths",
      about: "every part",
      fixture: unbuilt(
        "Alert",
        { title: "x".repeat(200), icon: "!", withCloseButton: true, w: 240 },
        "y".repeat(200),
      ),
      assert: ({ root }) => {
        for (const part of ["label", "message"]) {
          const element = partOf(root, part);
          expect(element.scrollWidth, `${part} is cut`).toBeGreaterThan(element.clientWidth);
          expect(computed(element, "text-overflow"), part).toBe("ellipsis");
        }
        const edge = root.getBoundingClientRect();
        expect(partOf(root, "icon").getBoundingClientRect().width, "icon").toBe(24);
        const button = partOf(root, "closeButton").getBoundingClientRect();
        expect(button.width, "close button").toBe(22);
        expect(button.right, "the close button's edge").toBeLessThanOrEqual(edge.right);
      },
      status: "holds",
    },
    {
      id: "Alert.accessibility.axe",
      says: "an Alert with a message, one with a title too and one with a close button have no accessibility violation",
      about: "every part",
      fixture: fixture("Alert", {}, message),
      assert: async ({ update, axe }) => {
        expect(await axe(), "a message").toEqual([]);
        update({ title: "Payment failed" });
        expect(await axe(), "a title").toEqual([]);
        update({ withCloseButton: true });
        expect(await axe(), "a close button").toEqual([]);
      },
      status: "holds",
    },
  ],
};
