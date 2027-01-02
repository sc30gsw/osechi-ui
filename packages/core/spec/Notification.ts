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
import type { FunctionSpec, Props, PropsOf, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "title",
    "icon",
    "loading",
    "color",
    "variant",
    "autoContrast",
    "radius",
    "withBorder",
    "withCloseButton",
    "onClose",
    "action",
    "actionPosition",
    "closeButtonProps",
    "loaderProps",
    "children",
  ],
  parts: [
    "root",
    "icon",
    "loader",
    "content",
    "body",
    "title",
    "description",
    "action",
    "closeButton",
  ],
  variables: [
    "--notification-radius",
    "--notification-color",
    "--notification-icon-bg",
    "--notification-icon-color",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const partsAtOnce = {
  ...reference,
  parts: ["root", "icon", "content", "body", "title", "description", "action", "closeButton"],
} as const satisfies Reference;

const staticClassesId = "Notification.statics.classes";

const { salmon, olive } = testColours;
const { renderRoot: _renderRoot, ...layout } = layoutStatuses;
const statuses = { ...layout, variant: "Button 3" } as const;

type NotificationProps = PropsOf<"Notification">;

const notification = (props: NotificationProps = {}) =>
  fixture("Notification", { title: "Saved", ...props }, "Your profile is up to date.");

const everyPart = (props: Props) =>
  unbuilt(
    "Notification",
    { title: "Saved", icon: "i", action: "Undo", ...props },
    "Your profile is up to date.",
  );

const withAction = (props: NotificationProps = {}) => notification({ action: "Undo", ...props });

const undo = (label = "Undo") =>
  Object.assign(document.createElement("button"), { textContent: label });

const black = "color(srgb-linear 0 0 0)";
const white = "color(srgb-linear 1 1 1)";
const forcedWhite = "rgb(255, 255, 255)";

const icon = { part: "icon" } as const;
const loader = { part: "loader" } as const;
const titlePart = { part: "title" } as const;
const description = { part: "description" } as const;
const content = { part: "content" } as const;
const action = { part: "action" } as const;
const closeButton = { part: "closeButton" } as const;
const body = { part: "body" } as const;

const lineOf = (root: HTMLElement) => getComputedStyle(root, "::before");
const drawsLine = (root: HTMLElement) => lineOf(root).display !== "none";
const lineColour = (root: HTMLElement) => lineOf(root).backgroundColor;
const cornerOf = (root: HTMLElement) => computed(root, "border-top-left-radius");
const sizeOf = (element: Element) => [computed(element, "width"), computed(element, "height")];

function noIcon({ root, all }: Rendered, given: string): void {
  expect(all(icon), `icon parts, ${given}`).toHaveLength(0);
  expect(root.hasAttribute("data-with-icon"), `data-with-icon, ${given}`).toBe(false);
  expect(drawsLine(root), `the line, ${given}`).toBe(true);
}

const boxOf = (element: Element) => element.getBoundingClientRect();
const middleOf = (element: Element) => boxOf(element).top + boxOf(element).height / 2;
const phone = 390;
const wide = 1000;
const longText =
  "You get a letter with the number of the parcel as soon as it leaves our shop in Uji, and another when it reaches your town.";

const calls: string[] = [];

const recording = (props: PropsOf<"CloseButton"> = {}, prevents = false): NotificationProps => ({
  closeButtonProps: {
    ...props,
    onClick: (event: MouseEvent) => {
      if (prevents) event.preventDefault();
      calls.push(`onClick(${event.type})`);
    },
  },
  onClose: (...given: unknown[]) => calls.push(`onClose(${given.length})`),
});

const shared = sharedSuite({
  component: "Notification",
  reference: partsAtOnce,
  fixture: everyPart,
  statuses,
}).filter(({ id }) => id !== staticClassesId);

export const notificationSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    ...rootPromises<typeof reference>("Notification", everyPart).filter(
      ({ id }) => id !== "Notification.root.others",
    ),
    {
      id: "Notification.root.others",
      says: "an attribute Notification does not read, such as data-given or lang, lands on the root",
      about: "every part",
      fixture: everyPart({ "data-given": "given", lang: "en" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.lang, "lang").toBe("en");
      },
      status: "holds",
    },
    {
      id: staticClassesId,
      says: "Notification.classes maps each part to its stable class",
      about: "shared static classes",
      fixture: notification(),
      assert: ({ exports, classOf }) => {
        const classes: unknown = Reflect.get(Object(exports["Notification"]), "classes");
        expect(classes, "static classes").toEqual(
          Object.fromEntries(reference.parts.map((part) => [part, classOf({ part })])),
        );
      },
      status: "holds",
    },
    {
      id: "Notification.root.role",
      says: "the root is an alert, and a role it is given takes that place",
      about: "part root",
      fixture: notification(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("role"), "no role").toBe("alert");
        update({ role: "status" });
        expect(root.getAttribute("role"), "a role").toBe("status");
      },
      status: "holds",
    },
    {
      id: "Notification.accessibility.axe",
      says: "a Notification with an icon and a loading one have no accessibility violation",
      about: "every part",
      fixture: notification({ icon: "i" }),
      assert: async ({ update, axe }) => {
        expect(await axe(), "with an icon").toEqual([]);
        update({ loading: true });
        expect(await axe(), "loading").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Notification.title.heading",
      says: "title is written in the title part, above the description, and is no title attribute",
      about: "prop title",
      fixture: notification(),
      assert: ({ root, at }) => {
        expect(at(titlePart).textContent, "the title part").toBe("Saved");
        expect(at(titlePart).nextElementSibling, "the description after it").toBe(at(description));
        expect(root.hasAttribute("title"), "the HTML attribute").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Notification.title.nothing",
      says: "a title of false, null or an empty string writes no title part, and 0 writes 0",
      about: "part title",
      fixture: notification(),
      assert: ({ at, all, update }) => {
        for (const title of [false, null, ""]) {
          update({ title });
          expect(all(titlePart), `a title of ${JSON.stringify(title)}`).toHaveLength(0);
          expect(at(description).hasAttribute("data-with-title"), "data-with-title").toBe(false);
        }
        update({ title: 0 });
        expect(at(titlePart).textContent, "a title of 0").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Notification.description.children",
      says: "children are written in the description, inside the body, with a title and without one",
      about: "prop children",
      fixture: notification(),
      assert: ({ at, update }) => {
        expect(at(description).textContent, "with a title").toBe("Your profile is up to date.");
        expect(at(description).parentElement, "the body holds it").toBe(at(body));
        update({ title: undefined });
        expect(at(body).textContent, "without a title").toBe("Your profile is up to date.");
      },
      status: "holds",
    },
    {
      id: "Notification.description.with-title",
      says: "under a title the description has data-with-title and a colour of its own, and without one neither",
      about: "part description",
      fixture: notification(),
      assert: ({ root, at, update }) => {
        expect(at(description).hasAttribute("data-with-title"), "under a title").toBe(true);
        expect(computed(at(description), "color"), "under a title").not.toBe(
          computed(root, "color"),
        );
        update({ title: undefined });
        expect(at(description).hasAttribute("data-with-title"), "without a title").toBe(false);
        expect(computed(at(description), "color"), "without a title").toBe(computed(root, "color"));
      },
      status: "holds",
    },
    {
      id: "Notification.description.empty",
      says: "with no children the description is there, empty and without a box",
      about: "part description",
      fixture: fixture("Notification", { title: "Saved" }),
      assert: ({ at }) => {
        expect(at(description).childElementCount, "elements in it").toBe(0);
        expect(at(description).textContent, "text in it").toBe("");
        expect(computed(at(description), "display"), "its box").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Notification.icon.replaces-line",
      says: "an icon is written in the icon part with data-with-icon on the root in place of the line, which is back without it",
      about: "prop icon",
      fixture: notification({ icon: "i" }),
      assert: (rendered) => {
        const { root, at, update } = rendered;
        expect(at(icon).textContent, "the icon part").toBe("i");
        expect(root.firstElementChild, "the icon first").toBe(at(icon));
        expect(root.hasAttribute("data-with-icon"), "data-with-icon").toBe(true);
        expect(drawsLine(root), "the line").toBe(false);
        update({ icon: undefined });
        noIcon(rendered, "no icon");
      },
      status: "holds",
    },
    {
      id: "Notification.icon.nothing",
      says: "an icon of false, null or an empty string is no icon, and 0 is one",
      about: "part icon",
      fixture: notification({ icon: "i" }),
      assert: (rendered) => {
        for (const given of [false, null, ""]) {
          rendered.update({ icon: given });
          noIcon(rendered, `an icon of ${JSON.stringify(given)}`);
        }
        rendered.update({ icon: 0 });
        expect(rendered.at(icon).textContent, "an icon of 0").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Notification.loading.over-icon",
      says: "loading puts a loader in the place of the icon, which is back when loading ends",
      about: "prop loading",
      fixture: notification({ icon: "i", loading: true }),
      assert: ({ root, at, all, update }) => {
        expect(root.firstElementChild, "the loader first").toBe(at(loader));
        expect(all(icon), "icons while loading").toHaveLength(0);
        expect(root.hasAttribute("data-with-icon"), "data-with-icon").toBe(true);
        update({ loading: false });
        expect(all(loader), "loaders after").toHaveLength(0);
        expect(at(icon).textContent, "the icon after").toBe("i");
      },
      status: "holds",
    },
    {
      id: "Notification.loading.no-icon",
      says: "loading with no icon writes data-with-icon and draws no line until it ends",
      about: "prop loading",
      fixture: notification({ loading: true }),
      assert: (rendered) => {
        expect(rendered.root.hasAttribute("data-with-icon"), "data-with-icon").toBe(true);
        expect(drawsLine(rendered.root), "the line").toBe(false);
        rendered.update({ loading: false });
        noIcon(rendered, "after loading");
      },
      status: "holds",
    },
    {
      id: "Notification.loader.default",
      says: "the loader is 24 pixels wide and high, in the color of the Notification or the primary one",
      about: "part loader",
      fixture: notification({ loading: true, color: salmon }),
      assert: ({ at, update }) => {
        const paint = () => computed(at(loader), "--loader-color");
        expect(sizeOf(at(loader)), "size").toEqual(["24px", "24px"]);
        expect(paint(), "a color").toBe(salmon);
        update({ color: undefined });
        const unset = computedAs("color", paint());
        update({ color: "blue" });
        expect(computedAs("color", paint()), "the primary palette").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Notification.loader.theme-color",
      says: "a color that the theme gives Loader wins over the color of the Notification, and one in loaderProps wins over both",
      about: "prop loaderProps",
      fixture: {
        ...notification({ loading: true, color: "red" }),
        provider: {
          unbuilt: { theme: { components: { Loader: { defaultProps: { color: salmon } } } } },
        },
      },
      assert: ({ at, update }) => {
        const paint = () => computed(at(loader), "--loader-color");
        expect(paint(), "the theme").toBe(salmon);
        update({ loaderProps: { color: olive } });
        expect(paint(), "loaderProps").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Notification.loader.part",
      says: "attributes, classes and styles that name the loader reach it beside its stable class",
      about: "part loader",
      fixture: notification({
        loading: true,
        attributes: { loader: { "data-given": "given" } },
        classes: { loader: "given-loader" },
        styles: { loader: { "outline-color": salmon } },
      }),
      assert: ({ at, classOf }) => {
        const drawn = at(loader);
        expect(drawn.getAttribute("data-given"), "attributes.loader").toBe("given");
        expect([...drawn.classList], "its classes").toEqual(
          expect.arrayContaining(["given-loader", classOf(loader)]),
        );
        expect(computed(drawn, "outline-color"), "styles.loader").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Notification.loader.props",
      says: "loaderProps reach the loader over the size and color it has, and their class and style join its own",
      about: "prop loaderProps",
      fixture: notification({
        loading: true,
        color: olive,
        loaderProps: {
          type: "dots",
          size: 40,
          color: salmon,
          class: "given-loader",
          style: { "outline-color": salmon },
        },
      }),
      assert: ({ at, classOf }) => {
        const drawn = at(loader);
        expect(drawn.dataset["type"], "type").toBe("dots");
        expect(sizeOf(drawn), "size").toEqual(["40px", "40px"]);
        expect(computed(drawn, "--loader-color"), "color").toBe(salmon);
        expect([...drawn.classList], "its classes").toEqual(
          expect.arrayContaining(["given-loader", classOf(loader)]),
        );
        expect(computed(drawn, "outline-color"), "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Notification.loader.attributes-over-props",
      says: "an attribute that both loaderProps and attributes.loader give is the one of attributes",
      about: "prop loaderProps",
      fixture: notification({
        loading: true,
        loaderProps: { "data-given": "loaderProps" },
        attributes: { loader: { "data-given": "attributes" } },
      }),
      assert: ({ at }) => {
        expect(at(loader).getAttribute("data-given"), "data-given").toBe("attributes");
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.toggle",
      says: "there is a close button, and withCloseButton={false} takes it away",
      about: "prop withCloseButton",
      fixture: notification(),
      assert: ({ root, at, all, update }) => {
        expect(root.lastElementChild, "the close button last").toBe(at(closeButton));
        update({ withCloseButton: false });
        expect(all(closeButton), "withCloseButton={false}").toHaveLength(0);
        update({ withCloseButton: true });
        expect(all(closeButton), "withCloseButton").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.look",
      says: "the close button is 22 pixels wide and high and its icon 16",
      about: "part closeButton",
      fixture: notification(),
      assert: ({ at }) => {
        const drawing = at(closeButton).querySelector("svg");
        if (drawing === null) throw new Error("The close button draws no icon.");
        expect(sizeOf(at(closeButton)), "the button").toEqual(["22px", "22px"]);
        expect(sizeOf(drawing), "the icon").toEqual(["16px", "16px"]);
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.name",
      says: "the close button is named by the aria-label in closeButtonProps, or Close without one or with a blank one",
      about: "part closeButton",
      fixture: notification(),
      assert: ({ at, update }) => {
        expect(at(closeButton).getAttribute("aria-label"), "no name given").toBe("Close");
        update({ closeButtonProps: { "aria-label": "Dismiss" } });
        expect(at(closeButton).getAttribute("aria-label"), "a name given").toBe("Dismiss");
        update({ closeButtonProps: { "aria-label": " " } });
        expect(at(closeButton).getAttribute("aria-label"), "a blank name").toBe("Close");
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.props",
      says: "closeButtonProps reach the close button over what it has, and their class and style join its own",
      about: "prop closeButtonProps",
      fixture: notification({
        closeButtonProps: {
          size: "xl",
          iconSize: 30,
          class: "given-close",
          style: { "outline-color": salmon },
        },
      }),
      assert: ({ at, classOf }) => {
        const button = at(closeButton);
        const drawing = button.querySelector("svg");
        if (drawing === null) throw new Error("The close button draws no icon.");
        expect(computed(button, "width"), "size").toBe("44px");
        expect(sizeOf(drawing), "iconSize").toEqual(["30px", "30px"]);
        expect([...button.classList], "its classes").toEqual(
          expect.arrayContaining(["given-close", classOf(closeButton)]),
        );
        expect(computed(button, "outline-color"), "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.unstyled",
      says: "unstyled in closeButtonProps drops the look of the close button alone",
      about: "prop closeButtonProps",
      fixture: notification(),
      assert: ({ root, at, update }) => {
        expect(computed(at(closeButton), "width"), "styled").toBe("22px");
        update({ closeButtonProps: { unstyled: true } });
        expect(computed(at(closeButton), "width"), "unstyled").not.toBe("22px");
        expect(computed(root, "display"), "the Notification").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.attributes-over-props",
      says: "an attribute that both closeButtonProps and attributes.closeButton give is the one of attributes",
      about: "prop closeButtonProps",
      fixture: notification({
        closeButtonProps: { "data-given": "closeButtonProps" },
        attributes: { closeButton: { "data-given": "attributes" } },
      }),
      assert: ({ at }) => {
        expect(at(closeButton).getAttribute("data-given"), "data-given").toBe("attributes");
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.click",
      says: "a click of the close button calls onClick of closeButtonProps with the event, then onClose with nothing, and leaves the Notification to the app",
      about: "prop onClose",
      fixture: notification(recording()),
      assert: ({ root, at }) => {
        calls.length = 0;
        at(closeButton).click();
        expect(calls, "calls").toEqual(["onClick(click)", "onClose(0)"]);
        expect(root.isConnected, "the Notification").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.prevented",
      says: "an onClick in closeButtonProps that prevents the default does not stop onClose",
      about: "prop onClose",
      fixture: notification(recording({}, true)),
      assert: ({ at }) => {
        calls.length = 0;
        at(closeButton).click();
        expect(calls, "calls").toEqual(["onClick(click)", "onClose(0)"]);
      },
      status: "holds",
    },
    {
      id: "Notification.close-button.disabled",
      says: "a close button that closeButtonProps disable calls neither onClick nor onClose",
      about: "prop closeButtonProps",
      fixture: notification(recording({ disabled: true })),
      assert: ({ at }) => {
        calls.length = 0;
        at(closeButton).click();
        expect(calls, "calls").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Notification.action.slot",
      says: "action takes any element, and several, between the text and the close button, and without something in it the body stays the same element with nothing after it",
      about: "prop action",
      fixture: notification(),
      assert: ({ at, all, update }) => {
        const text = at(body);
        for (const given of [undefined, null, false, ""]) {
          update({ action: given });
          expect(all(action), `action of ${JSON.stringify(given)}`).toHaveLength(0);
          expect([...at(content).children], "the text alone").toEqual([text]);
          expect(at(body).hasAttribute("data-action-position"), "data-action-position").toBe(false);
        }
        const given = [undo(), undo("Show the order")];
        update({ action: given });
        expect([...at(action).children], "what it holds").toEqual(given);
        expect(at(body), "the same body").toBe(text);
        expect([...at(content).children], "text, then action").toEqual([text, at(action)]);
        expect(at(content).nextElementSibling, "then the close button").toBe(at(closeButton));
        update({ action: undefined });
        expect(at(body), "the same body after").toBe(text);
        expect(all(action), "after").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Notification.action.click",
      says: "a click in the action does not call onClose, and leaves the Notification to the app",
      about: "prop action",
      fixture: notification(recording()),
      assert: ({ root, at, update }) => {
        calls.length = 0;
        const button = undo();
        update({ action: button });
        button.click();
        expect(calls, "calls").toEqual([]);
        expect(root.isConnected, "the Notification").toBe(true);
        expect(at(action).contains(button), "the button").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Notification.action.row",
      says: "two elements stand side by side 12 pixels apart, and one under the other where they do not fit",
      about: "part action",
      fixture: notification({ w: 420 }),
      assert: async ({ at, atWidth, update }) => {
        const [first, second] = [undo(), undo("Show")];
        update({ action: [first, second] });
        await atWidth(wide, () => {
          expect(boxOf(second).left - boxOf(first).right, "between them").toBeCloseTo(12, 0);
          expect(boxOf(first).left, "after the text").toBeGreaterThan(boxOf(at(body)).right);
          second.textContent = longText.slice(0, 50);
          update({ w: 380, actionPosition: "bottom" });
          expect(boxOf(second).top, "under the first").toBeGreaterThan(boxOf(first).bottom);
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.beside",
      says: "on a wide page the action is after the text and centred with it, 20 pixels before the close button, or at the end without one",
      about: "part action",
      fixture: withAction({ w: 420 }),
      assert: async ({ root, at, atWidth, update }) => {
        await atWidth(wide, () => {
          const pressed = boxOf(at(action));
          expect(pressed.left, "after the text").toBeGreaterThan(boxOf(at(body)).right);
          expect(middleOf(at(action)), "its middle").toBeCloseTo(middleOf(at(body)), 0);
          expect(middleOf(at(closeButton)), "the close button").toBeCloseTo(
            middleOf(at(action)),
            0,
          );
          expect(boxOf(at(closeButton)).left - pressed.right, "the gap").toBeCloseTo(20, 0);
          update({ withCloseButton: false });
          expect(boxOf(root).right - boxOf(at(action)).right, "the end").toBeCloseTo(12, 0);
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.under",
      says: "on a phone the action is under the text, in line with the title and as wide as the text, and the close button stays at the end",
      about: "part content",
      fixture: withAction({ icon: "i" }),
      assert: async ({ root, at, atWidth }) => {
        await atWidth(phone, () => {
          const pressed = boxOf(at(action));
          expect(pressed.top, "under the text").toBeGreaterThanOrEqual(boxOf(at(body)).bottom);
          expect(pressed.left, "in line with the title").toBeCloseTo(boxOf(at(titlePart)).left, 0);
          expect(pressed.width, "its width").toBeCloseTo(boxOf(at(body)).width, 0);
          expect(boxOf(root).right - boxOf(at(closeButton)).right, "the end").toBeCloseTo(12, 0);
          expect(middleOf(at(closeButton)), "its middle").toBeCloseTo(middleOf(root), 0);
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.narrow",
      says: "a Notification with no room for 10rem of text beside the action has the action under the text on a wide page too",
      about: "part content",
      fixture: withAction({ w: 260 }),
      assert: async ({ at, atWidth }) => {
        await atWidth(wide, () => {
          expect(boxOf(at(action)).top, "under the text").toBeGreaterThanOrEqual(
            boxOf(at(body)).bottom,
          );
          expect(boxOf(at(body)).width, "the text").toBeGreaterThan(160);
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.short-text",
      says: "a Notification as wide as its content keeps the action after a text shorter than 10rem on a wide page, and is not wider than its parent in one with less room",
      about: "part content",
      fixture: fixture(
        "Notification",
        { title: "Saved", w: "fit-content", action: "Undo" },
        "All done.",
      ),
      assert: async ({ root, container, at, atWidth }) => {
        await atWidth(wide, () => {
          container.style.width = "max-content";
          const text = boxOf(at(body));
          expect(text.width, "the text").toBeCloseTo(160, 0);
          expect(boxOf(at(action)).left, "after the text").toBeGreaterThan(text.right);
          container.style.width = "220px";
          expect(boxOf(at(action)).top, "under the text").toBeGreaterThanOrEqual(
            boxOf(at(body)).bottom,
          );
          expect(boxOf(root).width, "the Notification").toBeCloseTo(220, 0);
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.bottom",
      says: "an actionPosition of bottom puts the action under the text on a wide page too, in line with the title and as wide as the text, and auto puts it back beside the text",
      about: "prop actionPosition",
      fixture: withAction({ w: 420, actionPosition: "bottom" }),
      assert: async ({ at, atWidth, update }) => {
        for (const width of [wide, phone]) {
          await atWidth(width, () => {
            const [pressed, text] = [boxOf(at(action)), boxOf(at(body))];
            expect(pressed.top, `under the text at ${width}`).toBeGreaterThanOrEqual(text.bottom);
            expect(pressed.left, `in line at ${width}`).toBeCloseTo(boxOf(at(titlePart)).left, 0);
            expect(pressed.width, `its width at ${width}`).toBeCloseTo(text.width, 0);
          });
        }
        await atWidth(wide, () => {
          for (const given of ["auto", undefined] as const) {
            update({ actionPosition: given });
            expect(boxOf(at(action)).left, String(given)).toBeGreaterThan(boxOf(at(body)).right);
          }
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.bottom-width",
      says: "a Notification as wide as its content, with the action at the bottom or under the text on a phone, is no wider than the wider of its text and its action needs",
      about: "prop actionPosition",
      fixture: withAction({ w: "max-content", actionPosition: "bottom" }),
      assert: async ({ root, atWidth, update }) => {
        await atWidth(phone, () => {
          const { width } = boxOf(root);
          update({ actionPosition: "auto" });
          expect(boxOf(root).width, "auto on a phone").toBeCloseTo(width, 0);
          update({ action: undefined });
          expect(width, "the width").toBeCloseTo(boxOf(root).width + 8, 0);
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.right",
      says: "an actionPosition of right keeps the action after the text on a phone and with little room, where a long label is cut and the text keeps half of the room",
      about: "prop actionPosition",
      fixture: withAction({ w: 300, actionPosition: "right" }),
      assert: async ({ root, at, atWidth, update }) => {
        for (const width of [wide, phone]) {
          await atWidth(width, () => {
            for (const children of ["Undo", undo(longText)]) {
              update({ action: children });
              const [pressed, text] = [boxOf(at(action)), boxOf(at(body))];
              expect(pressed.left, `after the text at ${width}`).toBeGreaterThan(text.right);
              expect(middleOf(at(action)), `its middle at ${width}`).toBeCloseTo(
                middleOf(at(body)),
                0,
              );
              expect(pressed.right, "before the close button").toBeLessThan(
                boxOf(at(closeButton)).left,
              );
              expect(text.width, "the text").toBeGreaterThanOrEqual(
                Math.floor(boxOf(at(content)).width / 2),
              );
              expect(boxOf(root).width, "the Notification").toBeCloseTo(300, 0);
            }
          });
        }
      },
      status: "holds",
    },
    {
      id: "Notification.action.right-width",
      says: "a Notification as wide as its content, with the action at the right, shows the whole of an action wider than its text",
      about: "prop actionPosition",
      fixture: fixture("Notification", { w: "fit-content", actionPosition: "right" }, "Saved"),
      assert: async ({ container, at, atWidth, update }) => {
        await atWidth(wide, () => {
          container.style.width = "max-content";
          const [first, second] = [undo("Show the order"), undo("Show every other order")];
          update({ action: [first, second] });
          expect(boxOf(second).top, "in one row").toBeCloseTo(boxOf(first).top, 0);
          expect(boxOf(second).right, "inside the action").toBeLessThanOrEqual(
            boxOf(at(action)).right + 0.5,
          );
        });
      },
      status: "holds",
    },
    {
      id: "Notification.action.long-text",
      says: "a long text wraps, and the action and the close button stay inside the Notification",
      about: "part action",
      fixture: withAction({ w: 420, title: longText }),
      assert: async ({ root, at, atWidth }) => {
        for (const width of [wide, phone]) {
          await atWidth(width, () => {
            const outer = boxOf(root);
            for (const part of [action, closeButton]) {
              expect(boxOf(at(part)).right, `${part.part} at ${width}`).toBeLessThan(outer.right);
            }
            expect(boxOf(at(titlePart)).height, `lines at ${width}`).toBeGreaterThan(40);
          });
        }
      },
      status: "holds",
    },
    {
      id: "Notification.variant.icon",
      says: "the icon stands on the solid colour with filled, on a tint of it with light and on nothing with transparent, in three different looks, and an unlisted variant is filled",
      about: "prop variant",
      fixture: notification({ icon: "i", color: "red" }),
      assert: ({ root, at, update }) => {
        const look = () => [computed(at(icon), "background-color"), computed(at(icon), "color")];
        const filled = look();
        expect(root.getAttribute("data-variant"), "no variant").toBe("filled");
        update({ variant: "light" });
        const light = look();
        expect(light[0], "the ground of light").not.toBe(filled[0]);
        update({ variant: "transparent" });
        expect(computed(at(icon), "background-color"), "the ground of transparent").toBe(
          "rgba(0, 0, 0, 0)",
        );
        expect(look()[1], "the icon of transparent").not.toBe(filled[1]);
        update({ variant: "unlisted" });
        expect(look(), "an unlisted variant").toEqual(filled);
      },
      status: "holds",
    },
    {
      id: "Notification.variant.line",
      says: "the line and the loader keep the solid colour in every variant",
      about: "prop variant",
      fixture: notification({ color: "red" }),
      assert: ({ root, at, update }) => {
        const filled = lineColour(root);
        for (const variant of ["light", "transparent"]) {
          update({ variant, loading: false });
          expect(lineColour(root), `the line, ${variant}`).toBe(filled);
          update({ loading: true });
          expect(computedAs("color", computed(at(loader), "--loader-color")), variant).toBe(filled);
        }
      },
      status: "holds",
    },
    {
      id: "Notification.auto-contrast.prop",
      says: "autoContrast={false} writes a filled icon in white on a light color, over a theme whose autoContrast is on",
      about: "prop autoContrast",
      fixture: notification({ icon: "i", color: "#ffff99", autoContrast: false }),
      assert: ({ at, update }) => {
        expect(computed(at(icon), "color"), "false").toBe(forcedWhite);
        update({ autoContrast: true });
        expect(computed(at(icon), "color"), "true").toBe(black);
      },
      status: "holds",
    },
    {
      id: "Notification.icon.variables",
      says: "--notification-icon-bg paints the ground of the icon and --notification-icon-color the icon",
      about: "variable --notification-icon-bg",
      fixture: notification({
        icon: "i",
        style: { "--notification-icon-bg": olive, "--notification-icon-color": salmon },
      }),
      assert: ({ at }) => {
        expect(computed(at(icon), "background-color"), "the ground").toBe(olive);
        expect(computed(at(icon), "color"), "the icon").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Notification.icon.variable-color",
      says: "--notification-icon-color changes the icon and not the text",
      about: "variable --notification-icon-color",
      fixture: notification({ icon: "i", style: { "--notification-icon-color": salmon } }),
      assert: ({ at }) => {
        expect(computed(at(icon), "color"), "the icon").toBe(salmon);
        expect(computed(at(titlePart), "color"), "the title").not.toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Notification.color.line",
      says: "color paints the line of a Notification with no icon, and none paints it in the primary color",
      about: "prop color",
      fixture: notification({ color: salmon }),
      assert: ({ root, update }) => {
        expect(lineColour(root), "a color").toBe(salmon);
        update({ color: undefined });
        const unset = lineColour(root);
        update({ color: "blue" });
        expect(lineColour(root), "the primary palette").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Notification.color.icon",
      says: "color paints the ground of the icon, and none paints it in the primary color",
      about: "prop color",
      fixture: notification({ icon: "i", color: salmon }),
      assert: ({ at, update }) => {
        const ground = () => computed(at(icon), "background-color");
        expect(ground(), "a color").toBe(salmon);
        update({ color: undefined });
        const unset = ground();
        update({ color: "blue" });
        expect(ground(), "the primary palette").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Notification.color.palettes",
      says: "every palette name paints the line in a colour of its own, and no color paints the primary colour, blue",
      about: "prop color",
      fixture: notification(),
      assert: ({ root, update }) => {
        const unset = lineColour(root);
        const painted = paletteNames.map((color) => {
          update({ color });
          return [color, lineColour(root)] as const;
        });
        expect(new Set(painted.map(([, colour]) => colour)).size, "colours").toBe(
          paletteNames.length,
        );
        expect(Object.fromEntries(painted)["blue"], "the primary colour").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Notification.color.icon-text",
      says: "the icon is written in black on a light color and in white on a dark one, and in white on both under a theme whose autoContrast is false",
      about: "part icon",
      fixture: fixture("Box", {}, [
        notification({ icon: "i", color: "#ffff99" }),
        notification({ icon: "i", color: "#222244" }),
        unbuilt("OsechiProvider", { theme: { autoContrast: false } }, [
          notification({ icon: "i", color: "#ffff99" }),
        ]),
      ]),
      assert: ({ all }) => {
        const written = all({ of: "Notification", part: "icon" }).map((each) =>
          computed(each, "color"),
        );
        expect(written, "the text of each icon").toEqual([black, white, forcedWhite]);
      },
      status: "holds",
    },
    {
      id: "Notification.color.variable",
      says: "--notification-color paints the line",
      about: "variable --notification-color",
      fixture: notification({ style: { "--notification-color": olive } }),
      assert: ({ root }) => {
        expect(lineColour(root), "a custom --notification-color").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Notification.color.nested",
      says: "a Notification inside one with a color, a radius and an icon has its own line in the primary color and the default corners",
      about: "variable --notification-color",
      fixture: fixture("Box", {}, [
        fixture("Notification", { color: salmon, radius: 3, icon: "i" }, [notification()]),
        notification(),
      ]),
      assert: ({ all }) => {
        const [, inner, alone] = all({ of: "Notification", part: "root" });
        if (inner === undefined || alone === undefined) throw new Error("A root is missing.");
        expect(drawsLine(inner), "the line").toBe(true);
        expect(lineColour(inner), "its colour").toBe(lineColour(alone));
        expect(cornerOf(inner), "the corners").toBe(cornerOf(alone));
      },
      status: "holds",
    },
    {
      id: "Notification.radius.scale",
      says: "each radius from xs to xl gives the corners that step of the radius scale",
      about: "prop radius",
      fixture: notification(),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(cornerOf(root), radius).toBe(length);
        }
      },
      status: "holds",
    },
    {
      id: "Notification.radius.value",
      says: "a radius of a number is that many pixels, 0 included, and a length is that length",
      about: "variable --notification-radius",
      fixture: notification({ radius: 10 }),
      assert: ({ root, update }) => {
        expect(cornerOf(root), "10").toBe("10px");
        update({ radius: "2rem" });
        expect(cornerOf(root), "2rem").toBe("32px");
        update({ radius: 0 });
        expect(cornerOf(root), "0").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Notification.border.toggle",
      says: "withBorder writes data-with-border and draws a border of one pixel, and false neither",
      about: "prop withBorder",
      fixture: notification({ withBorder: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
        expect(computed(root, "border-top-width"), "the border").toBe("1px");
        update({ withBorder: false });
        expect(root.hasAttribute("data-with-border"), "data-with-border of false").toBe(false);
        expect(computed(root, "border-top-width"), "the border of false").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Notification.line.side",
      says: "the line is on the inline start: the right of a right-to-left page",
      about: "part root",
      fixture: { ...notification(), pageDir: "rtl" },
      assert: ({ root }) => {
        const { left, right } = lineOf(root);
        expect(Number.parseFloat(right), "from the right").toBeLessThan(Number.parseFloat(left));
      },
      status: "holds",
    },
    {
      id: "Notification.unstyled.parts",
      says: "unstyled takes the look off the loader and the close button too, and every part keeps its stable class",
      about: "every part",
      fixture: withAction({ unstyled: true, loading: true }),
      assert: ({ root, at, classOf }) => {
        const animated = root.getAnimations({ subtree: true });
        expect(animated, "what moves").toHaveLength(0);
        expect(computed(at(closeButton), "appearance"), "the close button").not.toBe("none");
        for (const part of reference.parts.filter((name) => name !== "icon")) {
          expect(at({ part }).classList, part).toContain(classOf({ part }));
        }
      },
      status: "holds",
    },
  ],
};
