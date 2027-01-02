import { expect } from "vite-plus/test";
import {
  computed,
  fixture,
  givesBackItsEntry,
  innerOf,
  pixelsInRem,
  staticOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { AnyNode, Fixture, Node, Props, Rendered } from "#/spec/format.ts";
import {
  boxOf,
  dropdownOf,
  near,
  opened,
  type PopoverEntry,
  shows,
  soon,
} from "#/spec/popover-reference.ts";

const name = "PopoverScrollArea";
const place = { popover: 0, dropdown: 3, area: 4, content: 5 } as const;
const parts = ["root", "viewport", "content", "scrollbar", "thumb", "corner"] as const;

const tall = (height = 400): Node<"Box"> =>
  unbuilt("Box", { style: { height: `${height}px` } }, "Content");

const area = (props: Props = {}): Node<typeof name> =>
  unbuilt(name, { mah: 120, type: "always", ...props }, [tall()]);

type Around = { readonly popover?: Props; readonly dropdown?: Props };

const holding = (content: AnyNode, { popover = {}, dropdown = {} }: Around = {}): Fixture =>
  opened({ width: 240, ...popover }, { ofDropdown: dropdown, content: [content] });

const partOf = ({ at }: Pick<Rendered, "at">, part: (typeof parts)[number]) =>
  at({ of: name, part });

function verticalBarOf({ all }: Pick<Rendered, "all">): HTMLElement {
  const bar = all({ of: name, part: "scrollbar" }).find(
    ({ dataset }) => dataset["orientation"] === "vertical",
  );
  if (bar === undefined) throw new Error("The area has no vertical scrollbar.");
  return bar;
}

const gutterOf = (rendered: Pick<Rendered, "at">) =>
  computed(partOf(rendered, "root"), "--popover-scroll-area-gutter");

function insetsOf(rendered: Rendered) {
  const dropdown = boxOf(dropdownOf(rendered));
  const inset = (element: Element) => {
    const { left, right } = boxOf(element);
    return { left: left - dropdown.left, right: dropdown.right - right };
  };
  return {
    content: inset(innerOf(partOf(rendered, "content"))),
    scrollbar: inset(verticalBarOf(rendered)),
  };
}

const holds = (entry: Omit<PopoverEntry, "status" | "about">): PopoverEntry => ({
  ...entry,
  about: `export ${name}`,
  status: "holds",
});

let received: unknown;

export const popoverScrollArea: readonly PopoverEntry[] = [
  holds({
    id: "Popover.scroll-area.edge",
    says: "Popover.ScrollArea scrolls its content inside the dropdown, its scrollbar touches the edge of the dropdown, and its content keeps the padding of the dropdown on both sides, also while it fits",
    fixture: holding(area()),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() =>
        expect(insetsOf(rendered), "while it overflows").toMatchObject({
          content: { left: near(16), right: near(16) },
          scrollbar: { right: near(0) },
        }),
      );
      expect(boxOf(dropdownOf(rendered)).height, "height").toEqual(near(152));
      const viewport = partOf(rendered, "viewport");
      viewport.scrollTo({ top: 50 });
      expect(viewport.scrollTop, "scrolled").toBe(50);
      rendered.update({ style: { height: "20px" } }, place.content);
      expect(boxOf(dropdownOf(rendered)).height, "height while it fits").toEqual(near(52));
      expect(insetsOf(rendered).content, "while it fits").toEqual({
        left: near(16),
        right: near(16),
      });
    },
  }),
  holds({
    id: "Popover.scroll-area.right-to-left",
    says: "in right-to-left text the scrollbar of Popover.ScrollArea touches the left edge of the dropdown, and the content keeps the padding there",
    fixture: {
      ...holding(area(), { dropdown: { style: { padding: "16px 10px 16px 24px" } } }),
      pageDir: "rtl",
    },
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => expect(gutterOf(rendered)).toBe("24px"));
      const { content, scrollbar } = insetsOf(rendered);
      expect(content, "content").toEqual({ left: near(24), right: near(10) });
      expect(scrollbar.left, "scrollbar").toEqual(near(0));
    },
  }),
  holds({
    id: "Popover.scroll-area.offset-scrollbars",
    says: "Popover.ScrollArea keeps its content clear of a scrollbar that is wider than the padding of the dropdown, and offsetScrollbars={false} leaves it the padding alone",
    fixture: holding(area({ scrollbarSize: 12 }), { dropdown: { p: 2 } }),
    assert: async (rendered) => {
      await shows(rendered);
      const root = partOf(rendered, "root");
      await soon(() => expect(insetsOf(rendered).content.right).toEqual(near(12)));
      expect(root.hasAttribute("data-offset-content"), "data-offset-content").toBe(true);
      expect(insetsOf(rendered).scrollbar.right, "scrollbar").toEqual(near(0));
      rendered.update({ offsetScrollbars: false }, place.area);
      expect(insetsOf(rendered).content.right, "offsetScrollbars={false}").toEqual(near(2));
      expect(root.hasAttribute("data-offset-content"), "off").toBe(false);
    },
  }),
  holds({
    id: "Popover.scroll-area.bar-on-the-other-side",
    says: "verticalScrollbarPosition puts the scrollbar of Popover.ScrollArea at that edge of the dropdown and keeps the content clear of it there",
    fixture: holding(area({ scrollbarSize: 20, verticalScrollbarPosition: "left" })),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() =>
        expect(insetsOf(rendered), "left").toMatchObject({
          content: { left: near(20), right: near(16) },
          scrollbar: { left: near(0) },
        }),
      );
      rendered.update({ verticalScrollbarPosition: "right" }, place.area);
      await soon(() =>
        expect(insetsOf(rendered), "right").toMatchObject({
          content: { left: near(16), right: near(20) },
          scrollbar: { right: near(0) },
        }),
      );
    },
  }),
  holds({
    id: "Popover.scroll-area.bar-at-the-start-in-right-to-left",
    says: "verticalScrollbarPosition right puts the scrollbar of Popover.ScrollArea at the right edge of a dropdown that reads from right to left and has other padding at each side",
    fixture: {
      ...holding(area({ verticalScrollbarPosition: "right" }), {
        dropdown: { style: { "padding-left": "12px", "padding-right": "28px" } },
      }),
      pageDir: "rtl",
    },
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() =>
        expect(insetsOf(rendered)).toMatchObject({
          content: { left: near(12), right: near(28) },
          scrollbar: { right: near(0) },
        }),
      );
    },
  }),
  holds({
    id: "Popover.scroll-area.padding-changes",
    says: "the scrollbar of Popover.ScrollArea stays at the edge of a dropdown whose padding changes while it is open",
    fixture: holding(area(), { dropdown: { p: 24 } }),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => expect(gutterOf(rendered)).toBe("24px"));
      for (const p of [8, 24]) {
        rendered.update({ p }, place.dropdown);
        await soon(() =>
          expect(insetsOf(rendered), `padding ${p}`).toMatchObject({
            content: { right: near(p) },
            scrollbar: { right: near(0) },
          }),
        );
      }
    },
  }),
  holds({
    id: "Popover.scroll-area.defaults",
    says: "Popover.ScrollArea has a scrollbar 4px wide that shows while it scrolls, unless scrollbarSize and type say otherwise",
    fixture: holding(area({ type: undefined })),
    assert: async (rendered) => {
      await shows(rendered);
      const root = partOf(rendered, "root");
      expect(computed(root, "--scrollarea-scrollbar-size")).toBe(pixelsInRem(4));
      const viewport = partOf(rendered, "viewport");
      await soon(() => expect(viewport.tabIndex, "measured").toBe(0));
      expect(verticalBarOf(rendered).hasAttribute("data-visible"), "at rest").toBe(false);
      viewport.scrollTo({ top: 50 });
      await soon(() =>
        expect(verticalBarOf(rendered).hasAttribute("data-visible"), "scrolling").toBe(true),
      );
      rendered.update({ scrollbarSize: 10 }, place.area);
      expect(boxOf(verticalBarOf(rendered)).width, "scrollbarSize").toEqual(near(10));
      rendered.update({ type: "always", scrollHideDelay: 0 }, place.area);
      expect(verticalBarOf(rendered).hasAttribute("data-visible"), "type").toBe(true);
    },
  }),
  holds({
    id: "Popover.scroll-area.nearest-padding",
    says: "Popover.ScrollArea reaches over the padding of the nearest element around it that has one",
    fixture: holding(
      unbuilt("Box", { style: { "padding-right": "10px" } }, [unbuilt("Box", {}, [area()])]),
    ),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => expect(gutterOf(rendered)).toBe("10px"));
      expect(insetsOf(rendered)).toMatchObject({
        content: { right: near(26) },
        scrollbar: { right: near(16) },
      });
    },
  }),
  holds({
    id: "Popover.scroll-area.no-padding",
    says: "Popover.ScrollArea stops at a dropdown with no padding, and leaves out the padding of the page around it",
    fixture: fixture("Box", { style: { padding: "30px" } }, [
      opened({ width: 240 }, { ofDropdown: { p: 0 }, content: [area()] }),
    ]),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => expect(gutterOf(rendered)).toBe("0px"));
      expect(insetsOf(rendered)).toMatchObject({
        content: { right: near(4) },
        scrollbar: { right: near(0) },
      });
    },
  }),
  holds({
    id: "Popover.scroll-area.kept-mounted",
    says: "Popover.ScrollArea in a dropdown that was kept on the page while closed has its scrollbar at the edge once the dropdown opens",
    fixture: holding(area(), {
      popover: { opened: false, keepMounted: true, withArrow: true },
    }),
    assert: async (rendered) => {
      rendered.update({ opened: true }, place.popover);
      await shows(rendered);
      await soon(() =>
        expect(insetsOf(rendered)).toMatchObject({
          content: { left: near(16), right: near(16) },
          scrollbar: { right: near(0) },
        }),
      );
    },
  }),
  holds({
    id: "Popover.scroll-area.root",
    says: "Popover.ScrollArea is one area: what it is given for its root and its parts, and the theme's defaultProps, reach them",
    fixture: {
      ...holding(
        area({
          id: "given",
          ref: (element: unknown) => (received = element),
          class: "given-class",
          classes: { thumb: "given-thumb" },
          mod: { open: true },
          mt: 12,
        }),
      ),
      provider: {
        unbuilt: { theme: { components: { [name]: { defaultProps: { scrollbarSize: 20 } } } } },
      },
    },
    assert: async (rendered) => {
      await shows(rendered);
      const root = partOf(rendered, "root");
      expect(received, "ref").toBe(root);
      expect(root.id, "attribute").toBe("given");
      expect(root.classList.contains("given-class"), "class").toBe(true);
      expect(root.dataset, "mod").toMatchObject({ autosize: "", open: "", offsetContent: "" });
      expect(computed(root, "margin-top"), "style props").toBe("12px");
      expect(partOf(rendered, "thumb").classList.contains("given-thumb"), "classes").toBe(true);
      expect(computed(root, "--scrollarea-scrollbar-size"), "theme").toBe(pixelsInRem(20));
    },
  }),
  holds({
    id: "Popover.scroll-area.statics",
    says: "Popover.ScrollArea and Combobox.ScrollArea are the exported PopoverScrollArea, whose classes names each part and whose extend gives back its entry",
    fixture: holding(area()),
    assert: ({ exports, classOf }) => {
      expect(staticOf(exports, "Popover", "ScrollArea")).toBe(exports[name]);
      expect(staticOf(exports, "Combobox", "ScrollArea")).toBe(exports[name]);
      expect(staticOf(exports, name, "classes")).toEqual(
        Object.fromEntries(parts.map((part) => [part, classOf({ of: name, part })])),
      );
      givesBackItsEntry(exports, name);
    },
  }),
];
