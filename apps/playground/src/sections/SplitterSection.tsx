import { createSplitter } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const share = { defaultSize: 30, min: 15, max: 70, collapsible: true, collapseThreshold: 8 };
const pixels = {
  defaultSize: "200px",
  min: "120px",
  max: "400px",
  collapsible: true,
  collapseThreshold: "60px",
} as const;

export function SplitterSection() {
  const [fixed, setFixed] = createSignal(false);
  const [disabled, setDisabled] = createSignal(false);
  const [narrow, setNarrow] = createSignal(false);
  const [rtl, setRtl] = createSignal(false);
  const [drags, setDrags] = createSignal(0);
  const splitter = createSplitter({
    panels: () => [fixed() ? pixels : share, { defaultSize: 70, min: 20 }],
    onResizeEnd: () => setDrags((count) => count + 1),
  });
  const pane = (index: number) => ({
    ...splitter.getPaneStyle(index),
    "min-width": "0",
    overflow: "hidden",
  });
  const reach = () => {
    const handle = splitter.getHandleProps({ index: 0 });
    return `${handle["aria-valuemin"]} to ${handle["aria-valuemax"]}`;
  };
  const setUnit = (isFixed: boolean) => {
    setFixed(isFixed);
    splitter.setSizes(isFixed ? [pixels.defaultSize, 70] : [share.defaultSize, 70]);
  };

  return (
    <section id="splitter" aria-labelledby="splitter-heading">
      <h2 id="splitter-heading">Splitter</h2>
      <label>
        <input
          type="checkbox"
          checked={fixed()}
          onChange={(event) => setUnit(event.currentTarget.checked)}
        />
        Sidebar in pixels
      </label>
      <label>
        <input
          type="checkbox"
          checked={narrow()}
          onChange={(event) => setNarrow(event.currentTarget.checked)}
        />
        Narrow container
      </label>
      <label>
        <input
          type="checkbox"
          checked={disabled()}
          onChange={(event) => setDisabled(event.currentTarget.checked)}
        />
        Handle disabled
      </label>
      <label>
        <input
          type="checkbox"
          checked={rtl()}
          onChange={(event) => setRtl(event.currentTarget.checked)}
        />
        Right to left
      </label>
      <div
        ref={splitter.ref}
        data-testid="splitter-panes"
        dir={rtl() ? "rtl" : "ltr"}
        style={{ display: "flex", width: narrow() ? "400px" : "600px", height: "160px" }}
      >
        <div data-testid="splitter-sidebar" style={{ ...pane(0), background: "#dbe4ff" }}>
          Sidebar
        </div>
        <div
          aria-label="Sidebar width"
          {...splitter.getHandleProps({ index: 0, disabled: disabled() })}
          style={{
            flex: "0 0 12px",
            margin: "0 -6px",
            "z-index": 1,
            cursor: disabled() ? "default" : "col-resize",
            "touch-action": "none",
            background: splitter.activeHandle() === 0 ? "#f08c00" : "#495057",
          }}
        />
        <div data-testid="splitter-main" style={{ ...pane(1), background: "#ebfbee" }}>
          Main text that a drag over it leaves unselected
        </div>
      </div>
      <button type="button" onClick={() => splitter.toggleCollapse(0)}>
        Collapse or expand the sidebar
      </button>
      <p>
        Sizes:{" "}
        <output data-testid="splitter-sizes">
          {splitter
            .sizes()
            .map((size) => (typeof size === "number" ? `${Math.round(size)}` : size))
            .join(" and ")}
        </output>
        , the handle goes from <output data-testid="splitter-reach">{reach()}</output>, drags ended:{" "}
        <output data-testid="splitter-drags">{drags()}</output>
      </p>
    </section>
  );
}

placeOnPage(SplitterSection, 410);
