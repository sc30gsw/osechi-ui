import { expect, test, vi } from "vite-plus/test";
import { basic, library, shown } from "#/tests/popover-pages.tsx";

const { Popover } = library;

const open = { defaultOpened: true, transitionProps: { duration: 0 } };

function tallPage() {
  const spacer = document.createElement("div");
  spacer.style.height = "3000px";
  document.body.append(spacer);
  return {
    [Symbol.dispose]() {
      window.scrollTo(0, 0);
      spacer.remove();
    },
  };
}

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
  const dropdown = page.get("dropdown").getBoundingClientRect();
  expect(heard).toMatchObject({
    placement: "bottom",
    rects: {
      reference: { x: left, y: top, width, height },
      floating: { x: expect.closeTo(dropdown.x, 0), y: expect.closeTo(dropdown.y, 0) },
    },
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
  "position bottom-start lines the dropdown and its arrow up with the start of the target in %s text",
  async (dir) => {
    using page = shown(() => (
      <div dir={dir} style={{ position: "absolute", left: "150px", top: "200px" }}>
        <Popover {...open} position="bottom-start" withinPortal={false} withArrow>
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
    const isOverTheTarget = () => {
      const arrow = page.get("dropdown").querySelector(".osechi-Popover-arrow") as HTMLElement;
      const { left, right } = page.get("target").getBoundingClientRect();
      const middle = middleOf(arrow.getBoundingClientRect());
      return left < middle && middle < right;
    };
    await expect.poll(isOverTheTarget).toBe(true);
  },
);

test("the size middleware gives a dropdown more height as the page scrolls its target up", async () => {
  using _page = tallPage();
  using page = basic({ ...open, position: "bottom", middlewares: { size: true } });
  await page.opens();
  const height = () => Number.parseFloat(page.get("dropdown").style.maxHeight);
  await expect.poll(height).toBeGreaterThan(0);
  const before = height();
  window.scrollTo(0, 100);
  await expect.poll(height).toBeCloseTo(before + 100, 0);
});

test("a Popover with a right-click area alone, opened by the app, lies beside the area", async () => {
  using page = shown(() => (
    <Popover {...open} position="bottom">
      <Popover.ContextMenu>
        <div
          data-testid="area"
          style={{ position: "fixed", left: "150px", top: "50px", width: "80px", height: "40px" }}
        />
      </Popover.ContextMenu>
      <Popover.Dropdown data-testid="dropdown">
        <div style={{ width: "120px" }}>Text</div>
      </Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  const area = page.get("area").getBoundingClientRect();
  await expect
    .poll(() => {
      const box = page.get("dropdown").getBoundingClientRect();
      return [middleOf(box), box.top].map(Math.round);
    })
    .toEqual([middleOf(area), area.bottom + 8]);
});

test("a dropdown in right-to-left text with no room to the left starts at the left edge of its target", async () => {
  using page = shown(() => (
    <div dir="rtl" style={{ position: "absolute", left: "20px", top: "200px" }}>
      <Popover {...open} position="bottom-start" withinPortal={false}>
        <Popover.Target>
          <button type="button" data-testid="target" style={{ width: "60px" }}>
            Target
          </button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <div style={{ width: "200px" }}>Text</div>
        </Popover.Dropdown>
      </Popover>
    </div>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  const { left } = page.get("target").getBoundingClientRect();
  await expect.poll(() => page.get("dropdown").getBoundingClientRect().left).toBeCloseTo(left, 0);
});

test("a menu opened by a right click near the edge of the window stays inside it, also with inline", async () => {
  using page = shown(() => (
    <Popover transitionProps={{ duration: 0 }} middlewares={{ inline: true }}>
      <Popover.ContextMenu>
        <div data-testid="area" style={{ position: "fixed", inset: "0" }} />
      </Popover.ContextMenu>
      <Popover.Dropdown data-testid="dropdown">
        <div style={{ width: "120px" }}>Text</div>
      </Popover.Dropdown>
    </Popover>
  ));
  const edge = document.documentElement.clientWidth;
  page.get("area").dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      button: 2,
      clientX: edge - 10,
      clientY: 100,
    }),
  );
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  await expect
    .poll(() => Math.round(page.get("dropdown").getBoundingClientRect().right))
    .toBe(edge - 5);
});

test("a dropdown opened from its target turns over by the room of the target, not of the right-click area", async () => {
  using page = shown(() => (
    <Popover {...open} position="bottom">
      <Popover.Target>
        <button
          type="button"
          data-testid="target"
          style={{ position: "fixed", left: "100px", bottom: "10px", height: "40px" }}
        >
          Target
        </button>
      </Popover.Target>
      <Popover.ContextMenu>
        <div style={{ position: "fixed", left: "100px", top: "50px" }}>Area</div>
      </Popover.ContextMenu>
      <Popover.Dropdown data-testid="dropdown">
        <div style={{ height: "60px" }}>Text</div>
      </Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  await expect
    .poll(() =>
      Math.round(
        page.get("target").getBoundingClientRect().top -
          page.get("dropdown").getBoundingClientRect().bottom,
      ),
    )
    .toBe(8);
});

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
