import { expect } from "vite-plus/test";
import { atRest, framesDrawn, unbuilt } from "#/spec/fixtures.ts";
import { escape, press } from "#/spec/modal-actions.ts";
import {
  boxOf,
  closedTooltip,
  isShown,
  panelOf,
  pointerEnters,
  pointerLeaves,
  shownTooltip,
  shows,
  soon,
  targetAt,
  targetOf,
  type TooltipEntry,
} from "#/spec/tooltip-reference.ts";

const holds = (entry: Omit<TooltipEntry, "status">): TooltipEntry => ({
  ...entry,
  status: "holds",
});

const longWait = 600_000;

const heard: string[] = [];

export const tooltipBehaviour: readonly TooltipEntry[] = [
  holds({
    id: "Tooltip.state.opened",
    says: "with opened given only the app opens and closes the tooltip, and the pointer changes nothing",
    about: "prop opened",
    fixture: closedTooltip({ opened: false }),
    assert: async (rendered) => {
      pointerEnters(targetOf(rendered));
      await atRest();
      expect(isShown(rendered.root), "after the pointer").toBe(false);
      rendered.update({ opened: true });
      await shows(rendered);
      escape();
      await atRest();
      expect(isShown(rendered.root), "after Escape").toBe(true);
      rendered.update({ opened: false });
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Tooltip.state.default-opened",
    says: "defaultOpened shows the tooltip at first, and Escape closes it",
    about: "prop defaultOpened",
    fixture: closedTooltip({ defaultOpened: true }),
    assert: async (rendered) => {
      await shows(rendered);
      escape();
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Tooltip.state.disabled",
    says: "disabled shows no tooltip, whatever opened is, and one it closed stays closed once it is off",
    about: "prop disabled",
    fixture: closedTooltip({ defaultOpened: true }),
    assert: async (rendered) => {
      await shows(rendered);
      rendered.update({ disabled: true });
      await shows(rendered, false);
      rendered.update({ disabled: false });
      await atRest();
      expect(isShown(rendered.root), "enabled again").toBe(false);
      rendered.update({ disabled: true, opened: true });
      await atRest();
      expect(isShown(rendered.root), "opened and disabled").toBe(false);
    },
  }),
  holds({
    id: "Tooltip.delay.open",
    says: "openDelay is the wait of the pointer, 0 unless given",
    about: "prop openDelay",
    fixture: closedTooltip({ openDelay: longWait }),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      pointerEnters(target);
      await atRest();
      expect(isShown(rendered.root), "while it waits").toBe(false);
      pointerLeaves(target);
      rendered.update({ openDelay: undefined });
      pointerEnters(target);
      await shows(rendered);
    },
  }),
  holds({
    id: "Tooltip.delay.close",
    says: "closeDelay is the wait after the pointer left, 0 unless given",
    about: "prop closeDelay",
    fixture: closedTooltip({ closeDelay: longWait }),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      pointerEnters(target);
      await shows(rendered);
      pointerLeaves(target);
      await atRest();
      expect(isShown(rendered.root), "while it waits").toBe(true);
      rendered.update({ closeDelay: undefined });
      pointerEnters(target);
      pointerLeaves(target);
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Tooltip.events.given",
    says: "events says what opens the tooltip, and one it leaves out keeps its default",
    about: "prop events",
    fixture: closedTooltip({ events: { hover: false } }),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      pointerEnters(target);
      await atRest();
      expect(isShown(rendered.root), "hover off").toBe(false);
      rendered.update({ events: { touch: true } });
      pointerEnters(target, "touch");
      await shows(rendered);
      pointerLeaves(target);
      await shows(rendered, false);
      rendered.update({ events: { click: true } });
      press(target);
      await shows(rendered);
      press(target);
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Tooltip.interactive.pointer",
    says: "the shown tooltip takes the pointer, and interactive={false} lets it through",
    about: "prop interactive",
    decision: "Q606",
    fixture: shownTooltip(),
    assert: async (rendered) => {
      await shows(rendered);
      const { root, update } = rendered;
      const { left, top, width, height } = boxOf(root);
      const under = () => document.elementFromPoint(left + width / 2, top + height / 2);
      expect(root.contains(under()), "it takes the pointer").toBe(true);
      expect(root.hasAttribute("data-interactive")).toBe(true);
      update({ interactive: false });
      expect(root.contains(under()), "it lets the pointer through").toBe(false);
      expect(root.hasAttribute("data-interactive")).toBe(false);
    },
  }),
  holds({
    id: "Tooltip.dismiss.escape",
    says: "Escape closes the tooltip, and closeOnEscape={false} keeps it",
    about: "prop closeOnEscape",
    fixture: closedTooltip({ closeOnEscape: false }),
    assert: async (rendered) => {
      pointerEnters(targetOf(rendered));
      await shows(rendered);
      escape();
      await atRest();
      expect(isShown(rendered.root), "with closeOnEscape off").toBe(true);
      rendered.update({ closeOnEscape: undefined });
      escape();
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Tooltip.dismiss.outside",
    says: "a press outside closes the tooltip, and closeOnClickOutside={false} keeps it",
    about: "prop closeOnClickOutside",
    fixture: closedTooltip({ closeOnClickOutside: false }),
    assert: async (rendered) => {
      pointerEnters(targetOf(rendered));
      await shows(rendered);
      press(document.documentElement);
      await atRest();
      expect(isShown(rendered.root), "with closeOnClickOutside off").toBe(true);
      rendered.update({ closeOnClickOutside: undefined });
      press(document.documentElement);
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Tooltip.target.element",
    says: "target names the element the tooltip is for: an element, a selector or a function, and the children are not rendered",
    about: "prop target",
    fixture: unbuilt("Box", {}, [
      targetAt(),
      unbuilt(
        "Tooltip",
        {
          label: "Saves the page",
          opened: true,
          target: "[data-target]",
          transitionProps: { duration: 0 },
          withinPortal: false,
        },
        "Left out",
      ),
    ]),
    assert: async ({ at, container, update }) => {
      const target = targetOf({ container });
      const panel = at({ of: "Tooltip", part: "root" });
      await soon(() => expect(target.getAttribute("aria-describedby")).toBe(panel.id));
      expect(container.textContent).not.toContain("Left out");
      for (const given of [target, () => target]) {
        update({ target: () => null }, 2);
        await soon(() => expect(target.hasAttribute("aria-describedby")).toBe(false));
        update({ target: given }, 2);
        await soon(() => expect(target.getAttribute("aria-describedby")).toBe(panel.id));
      }
    },
  }),
  holds({
    id: "Tooltip.target.child",
    says: "the child is the target, rendered as it is, with aria-describedby only while the tooltip is shown",
    about: "prop children",
    fixture: closedTooltip({ opened: false }),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      expect(target.textContent).toBe("Save");
      expect(target.hasAttribute("aria-describedby"), "closed").toBe(false);
      rendered.update({ opened: true });
      await soon(() => expect(target.getAttribute("aria-describedby")).toBe(rendered.root.id));
      expect(rendered.root.getAttribute("role")).toBe("tooltip");
    },
  }),
  holds({
    id: "Tooltip.target.ref",
    says: "ref receives the target",
    about: "prop ref",
    fixture: shownTooltip({ ref: (element: Element) => element.setAttribute("data-referred", "") }),
    assert: (rendered) => {
      expect(targetOf(rendered).hasAttribute("data-referred")).toBe(true);
      expect(rendered.root.hasAttribute("data-referred")).toBe(false);
    },
  }),
  holds({
    id: "Tooltip.target.on-click",
    says: "onClick hears a press on the target, beside the target's own, and none on the tooltip",
    about: "prop onClick",
    fixture: shownTooltip({ onClick: () => void heard.push("click") }),
    assert: async (rendered) => {
      heard.length = 0;
      targetOf(rendered).click();
      expect(heard).toEqual(["click"]);
      rendered.root.click();
      expect(heard).toEqual(["click"]);
    },
  }),
  holds({
    id: "Tooltip.mount.keep",
    says: "keepMounted keeps a closed tooltip in the document, hidden",
    about: "prop keepMounted",
    fixture: closedTooltip({ opened: false }),
    assert: ({ root, container }) => {
      expect(root.checkVisibility(), "kept and closed").toBe(false);
      expect(container.contains(root)).toBe(true);
    },
  }),
  holds({
    id: "Tooltip.portal.shared",
    says: "the tooltip renders in the shared portal node, and withinPortal={false} leaves it beside the target",
    about: "prop withinPortal",
    fixture: unbuilt("Box", {}, [shownTooltip({ withinPortal: undefined })]),
    assert: async (rendered) => {
      expect(panelOf(rendered).closest("[data-osechi-shared-portal-node]")).not.toBeNull();
      rendered.update({ withinPortal: false }, 1);
      await atRest();
      expect(rendered.container.contains(panelOf(rendered))).toBe(true);
    },
  }),
  holds({
    id: "Tooltip.portal.props",
    says: "the target of portalProps holds the tooltip",
    about: "prop portalProps",
    fixture: unbuilt("Box", {}, [shownTooltip({ withinPortal: false })]),
    assert: async (rendered) => {
      const place = document.createElement("section");
      rendered.container.append(place);
      rendered.update({ portalProps: { target: place }, withinPortal: true }, 1);
      await atRest();
      expect(place.contains(panelOf(rendered))).toBe(true);
    },
  }),
  holds({
    id: "Tooltip.motion.default",
    says: "the tooltip enters in 150 milliseconds and leaves in 100, and transitionProps names another transition and its length",
    about: "prop transitionProps",
    fixture: shownTooltip({ transitionProps: undefined }),
    assert: async ({ root, update }) => {
      await framesDrawn();
      expect(getComputedStyle(root).transitionDuration).toBe("0.15s");
      expect(root.style.getPropertyValue("--layer-exit-duration")).toBe("100ms");
      update({ transitionProps: { transition: "fade", duration: 90 } });
      expect(getComputedStyle(root).transitionDuration).toBe("0.09s");
      expect(root.style.getPropertyValue("--layer-exit-duration")).toBe("90ms");
      expect(root.style.getPropertyValue("--layer-transition-property")).toBe("opacity");
    },
  }),
];
