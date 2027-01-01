import { expect, test, vi } from "vite-plus/test";
import { basic, library, shown } from "#/tests/popover-pages.tsx";

const { Popover } = library;

const open = { defaultOpened: true, transitionProps: { duration: 0 } };
const middleOf = ({ left, width }: DOMRect) => left + width / 2;

test("offset takes a distance from the target and one along it", async () => {
  using page = basic({
    ...open,
    position: "bottom-start",
    offset: { mainAxis: 20, crossAxis: 12 },
  });
  await page.opens();
  const target = page.get("target").getBoundingClientRect();
  const placed = () => {
    const { left, top } = page.get("dropdown").getBoundingClientRect();
    return [left - target.left, top - target.bottom].map(Math.round);
  };
  await expect.poll(placed).toEqual([12, 20]);
  page.setProps({ offset: { mainAxis: 8 } });
  await expect.poll(placed).toEqual([0, 8]);
});

test.each([
  [true, "over its first line"],
  [undefined, "over the box of both lines"],
])(
  "middlewares with inline={%s} puts the dropdown of a target of two lines %s",
  async (inline, _place) => {
    using page = shown(() => (
      <p style={{ position: "absolute", left: "60px", top: "300px", width: "200px", margin: "0" }}>
        <span style={{ display: "inline-block", width: "120px" }} />
        <Popover {...open} position="top" middlewares={{ inline }}>
          <Popover.Target>
            <span data-testid="target">
              <span style={{ display: "inline-block", width: "60px" }}>a</span>{" "}
              <span style={{ display: "inline-block", width: "100px" }}>b</span>
            </span>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <div style={{ width: "40px" }}>c</div>
          </Popover.Dropdown>
        </Popover>
      </p>
    ));
    await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
    const target = page.get("target");
    const [first] = target.getClientRects();
    const over = inline ? first : target.getBoundingClientRect();
    expect(middleOf(first as DOMRect)).not.toBeCloseTo(middleOf(target.getBoundingClientRect()), 0);
    await expect
      .poll(() => middleOf(page.get("dropdown").getBoundingClientRect()))
      .toBeCloseTo(middleOf(over as DOMRect), 0);
  },
);

test("apply of the size middleware hears the room, the place and the boxes of the target and the dropdown", async () => {
  const apply = vi.fn();
  using page = basic({ ...open, position: "bottom", middlewares: { size: { apply } } });
  await page.opens();
  await expect.poll(() => apply.mock.calls.length).toBeGreaterThan(0);
  const [heard] = apply.mock.lastCall ?? [];
  const target = page.get("target");
  const { left, top, width, height } = target.getBoundingClientRect();
  expect(heard).toMatchObject({
    placement: "bottom",
    rects: { reference: { x: left, y: top, width, height } },
    elements: { reference: target, floating: page.get("dropdown") },
  });
  expect(heard.availableHeight).toBeGreaterThan(page.get("dropdown").offsetHeight);
});

test("the arrow of a dropdown that starts at a narrow target points at the middle of the target", async () => {
  using page = shown(() => (
    <div style={{ position: "absolute", left: "150px", top: "200px" }}>
      <Popover {...open} position="bottom-start" withArrow arrowSize={12} arrowOffset={10}>
        <Popover.Target>
          <span data-testid="target" style={{ display: "block", width: "8px", height: "8px" }} />
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <div style={{ width: "100px" }}>Text</div>
        </Popover.Dropdown>
      </Popover>
    </div>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  const arrow = () => page.get("dropdown").querySelector(".osechi-Popover-arrow") as HTMLElement;
  await expect
    .poll(() => middleOf(arrow().getBoundingClientRect()))
    .toBeCloseTo(middleOf(page.get("target").getBoundingClientRect()), 0);
});

test.each(["ltr", "rtl"] as const)(
  "position bottom-start lines the dropdown up with the start of its target in %s text",
  async (dir) => {
    using page = shown(() => (
      <div dir={dir} style={{ position: "absolute", left: "150px", top: "200px" }}>
        <Popover {...open} position="bottom-start" withinPortal={false}>
          <Popover.Target>
            <button type="button" data-testid="target" style={{ width: "60px" }}>
              Target
            </button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <div style={{ width: "120px" }}>Text</div>
          </Popover.Dropdown>
        </Popover>
      </div>
    ));
    await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
    const start = dir === "rtl" ? "right" : "left";
    await expect
      .poll(() => page.get("dropdown").getBoundingClientRect()[start])
      .toBeCloseTo(page.get("target").getBoundingClientRect()[start], 0);
  },
);

test("apply that makes the dropdown too tall on one side alone does not turn it over forever", async () => {
  const turned = vi.fn();
  using page = basic(
    {
      ...open,
      position: "bottom",
      preventPositionChangeWhenVisible: false,
      onPositionChange: turned,
      middlewares: {
        flip: true,
        size: {
          apply: ({ placement, elements }) => {
            elements.floating.style.height = placement === "bottom" ? "450px" : "60px";
          },
        },
      },
    },
    { left: 150, top: 500 },
  );
  await page.opens();
  const frames = async (count: number) => {
    for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
  };
  await frames(40);
  const turns = turned.mock.calls.length;
  expect(turns).toBeGreaterThan(0);
  await frames(40);
  expect(turned.mock.calls.length).toBe(turns);
});
