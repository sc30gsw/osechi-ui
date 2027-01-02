import { Toolbar } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["In a column", "No loop", "Tinted", "Lock alignment", "No Undo"] as const;

export function ToolbarSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const [bold, setBold] = createSignal(false);
  const [alignment, setAlignment] = createSignal<string | null>("left");
  const [marks, setMarks] = createSignal<string[]>([]);

  return (
    <section id="toolbar" aria-label="Toolbar">
      <h2>Toolbar</h2>
      <ToggleButtons names={settings} has={has} flip={flip} />
      <Toolbar
        ref={refOf("Toolbar")}
        aria-label="Text formatting"
        orientation={has("In a column") ? "vertical" : "horizontal"}
        loop={!has("No loop")}
        variant={has("Tinted") ? "light" : "filled"}
      >
        <Toolbar.Toggle ref={refOf("ToolbarToggle")} autoWidth disabled={has("No Undo")}>
          Undo
        </Toolbar.Toggle>
        <Toolbar.Toggle autoWidth active={bold()} onClick={() => setBold((on) => !on)}>
          Bold
        </Toolbar.Toggle>
        <Toolbar.Divider ref={refOf("ToolbarDivider")} />
        <Toolbar.ToggleGroup
          ref={refOf("ToolbarToggleGroup")}
          type="single"
          aria-label="Alignment"
          value={alignment()}
          onChange={(value) => setAlignment(value)}
          disabled={has("Lock alignment")}
        >
          <Toolbar.ToggleItem ref={refOf("ToolbarToggleItem")} value="left" autoWidth>
            Left
          </Toolbar.ToggleItem>
          <Toolbar.ToggleItem value="center" autoWidth>
            Center
          </Toolbar.ToggleItem>
          <Toolbar.ToggleItem value="right" autoWidth>
            Right
          </Toolbar.ToggleItem>
        </Toolbar.ToggleGroup>
        <Toolbar.Divider />
        <Toolbar.ToggleGroup
          type="multiple"
          aria-label="Marks"
          value={marks()}
          onChange={(values) => setMarks(values)}
        >
          <Toolbar.ToggleItem value="underline" autoWidth>
            Underline
          </Toolbar.ToggleItem>
          <Toolbar.ToggleItem value="strike" autoWidth>
            Strike
          </Toolbar.ToggleItem>
        </Toolbar.ToggleGroup>
        <Toolbar.Group ref={refOf("ToolbarGroup")} aria-label="Pages">
          <Toolbar.Toggle component="a" href="#toolbar" autoWidth>
            Help
          </Toolbar.Toggle>
          <Toolbar.Toggle component="a" href="#toolbar" autoWidth>
            News
          </Toolbar.Toggle>
        </Toolbar.Group>
      </Toolbar>
      <Toolbar aria-label="Zoom" size="xs" radius="md" withBorder={false}>
        <Toolbar.ToggleGroup type="single" aria-label="Zoom level" defaultValue="100">
          <Toolbar.ToggleItem value="50" autoWidth>
            50%
          </Toolbar.ToggleItem>
          <Toolbar.ToggleItem value="100" autoWidth>
            100%
          </Toolbar.ToggleItem>
          <Toolbar.ToggleItem value="800" autoWidth disabled>
            800%
          </Toolbar.ToggleItem>
        </Toolbar.ToggleGroup>
      </Toolbar>
      <output aria-label="Alignment held">{alignment() ?? "none"}</output>
      <output aria-label="Marks held">{marks().join(", ") || "none"}</output>
    </section>
  );
}

placeOnPage(ToolbarSection, 70);
