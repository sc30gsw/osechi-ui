import type { JSX } from "@solidjs/web";
import { Box, Group, Stack } from "@solix/core";
import { createContext, createSignal, createUniqueId, For, Show, useContext } from "solid-js";
import { isValue } from "#/src/element.ts";
import { canBeUnset, kindOf } from "#/src/kind-of.ts";
import type { ControlKind, Literal, Open, PropSpec, Value } from "#/src/spec.ts";

type ControlProps = {
  readonly spec: PropSpec;
  readonly value: unknown;
  readonly onChange: (name: string, value: Value | undefined) => void;
};

type KindProps<K extends ControlKind["kind"]> = ControlProps & {
  readonly kind: Extract<ControlKind, { kind: K }>;
  readonly id: string;
  readonly about: string;
};

/** The word a control shows for a prop left unset, which then takes the component's own value. */
export const unsetLabel = "default";
/** The name of the field beside a slider or swatches that takes any other value. */
export const customSuffix = "custom value";
/** The name of the shade select beside the swatches. */
export const shadeSuffix = "shade";
/** The choice, among swatches or a slider's steps, that takes a value they do not offer. */
export const customChoice = "custom";

/** How many times the reader pressed Reset, so a control drops a choice it holds on its own. */
export const ResetCount = createContext<() => number>(() => 0);

export const monospace = "var(--solix-font-family-monospace)";
const controlSize = "1.5rem";
export const squareControl = {
  width: controlSize,
  height: controlSize,
  margin: 0,
  "flex-shrink": 0,
  font: "inherit",
} as const;
const inheritedFont = { font: "inherit" } as const;
const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  "white-space": "nowrap",
} as const;
const swatchRing = "0 0 0 2px var(--solix-color-surface), 0 0 0 4px var(--solix-color-text)";
const swatchEdge = "inset 0 0 0 1px var(--solix-color-muted)";
const numeric = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;

function shown(value: unknown): string {
  if (value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

function freeValue(text: string, free: Open): Value | undefined {
  if (text.length === 0) return undefined;
  if (free === "number") return numeric.test(text) ? Number(text) : undefined;
  return free === "text-or-number" && numeric.test(text) ? Number(text) : text;
}

function current(props: ControlProps): unknown {
  return props.value ?? props.spec.defaultValue;
}

/** What the reader is told about a prop: its type, then its description. */
export function aboutOf(spec: PropSpec): string {
  return spec.description ? `${spec.type}. ${spec.description}` : spec.type;
}

function Label(props: {
  readonly for: string;
  readonly spec: PropSpec;
  readonly children: JSX.Element;
}) {
  return (
    <Box
      component="label"
      for={props.for}
      title={aboutOf(props.spec)}
      fz="sm"
      fw="600"
      c="text"
      ff={monospace}
      style={{ "overflow-wrap": "anywhere" }}
    >
      {props.children}
    </Box>
  );
}

function Legend(props: { readonly spec: PropSpec }) {
  return (
    <Box
      component="legend"
      title={aboutOf(props.spec)}
      fz="sm"
      fw="600"
      c="text"
      ff={monospace}
      p={0}
      style={{ "overflow-wrap": "anywhere" }}
    >
      {props.spec.name}
    </Box>
  );
}

function SwitchControl(props: KindProps<"switch">) {
  const checked = () =>
    typeof props.value === "boolean" ? props.value : props.spec.defaultValue === true;
  return (
    <Group gap="xs" wrap="nowrap">
      <input
        id={props.id}
        type="checkbox"
        role="switch"
        aria-describedby={props.about}
        checked={checked()}
        style={squareControl}
        onChange={(event) => props.onChange(props.spec.name, event.currentTarget.checked)}
      />
      <Label for={props.id} spec={props.spec}>
        {props.spec.name}
      </Label>
    </Group>
  );
}

function SegmentedControl(props: KindProps<"segmented">) {
  const group = createUniqueId();
  const choices = (): readonly (Literal | undefined)[] =>
    canBeUnset(props.spec) ? [undefined, ...props.kind.options] : props.kind.options;
  return (
    <Box component="fieldset" aria-describedby={props.about} m={0} p={0} bd="none" miw={0}>
      <Legend spec={props.spec} />
      <Group gap="sm" mt={4}>
        <For each={choices()}>
          {(option) => {
            const id = createUniqueId();
            return (
              <Group gap={4} wrap="nowrap">
                <input
                  id={id}
                  type="radio"
                  name={group}
                  value={String(option ?? unsetLabel)}
                  checked={current(props) === option}
                  style={squareControl}
                  onChange={() => props.onChange(props.spec.name, option)}
                />
                <Box component="label" for={id} fz="sm" c="text">
                  {String(option ?? unsetLabel)}
                </Box>
              </Group>
            );
          }}
        </For>
      </Group>
    </Box>
  );
}

function SelectControl(props: KindProps<"select">) {
  const chosen = () => props.kind.options.indexOf(current(props) as Literal);
  return (
    <Stack gap={4}>
      <Label for={props.id} spec={props.spec}>
        {props.spec.name}
      </Label>
      <Box
        component="select"
        id={props.id}
        aria-describedby={props.about}
        fz="sm"
        h={controlSize}
        miw={0}
        style={inheritedFont}
        onChange={(event: Event & { currentTarget: HTMLSelectElement }) => {
          const at = Number(event.currentTarget.value);
          props.onChange(props.spec.name, at < 0 ? undefined : props.kind.options[at]);
        }}
      >
        <Show when={props.kind.unset || chosen() < 0}>
          <option value="-1" selected={chosen() < 0}>
            {unsetLabel}
          </option>
        </Show>
        <For each={props.kind.options}>
          {(option, at) => (
            <option value={String(at())} selected={chosen() === at()}>
              {String(option)}
            </option>
          )}
        </For>
      </Box>
    </Stack>
  );
}

function FreeField(props: ControlProps & { readonly free: Open; readonly shows: boolean }) {
  const id = createUniqueId();
  return (
    <Stack gap={2}>
      <Box component="label" for={id} fz="xs" c="text">
        {`${props.spec.name} ${customSuffix}`}
      </Box>
      <Box
        component="input"
        id={id}
        type={props.free === "number" ? "number" : "text"}
        fz="sm"
        h={controlSize}
        miw={0}
        style={inheritedFont}
        value={props.shows ? shown(props.value) : ""}
        onInput={(event: InputEvent & { currentTarget: HTMLInputElement }) =>
          props.onChange(props.spec.name, freeValue(event.currentTarget.value, props.free))
        }
      />
    </Stack>
  );
}

function ScaleControl(props: KindProps<"scale">) {
  const resets = useContext(ResetCount);
  const custom = () =>
    props.value !== undefined && !props.kind.steps.includes(props.value as string);
  const [customChosen, setCustomChosen] = createSignal(() => {
    resets();
    return custom();
  });
  const steps = (): readonly (string | undefined)[] => [
    ...(canBeUnset(props.spec) ? [undefined] : []),
    ...props.kind.steps,
    ...(props.kind.free === false ? [] : [customChoice]),
  ];
  const position = () => {
    if (customChosen()) return steps().length - 1;
    const at = steps().indexOf(current(props) as string);
    return at < 0 ? 0 : at;
  };
  const step = () => steps()[position()] ?? unsetLabel;
  return (
    <Stack gap={4}>
      <Group gap="xs" justify="space-between" wrap="nowrap">
        <Label for={props.id} spec={props.spec}>
          {props.spec.name}
        </Label>
        <Box component="span" fz="sm" c="text" ff={monospace}>
          {step()}
        </Box>
      </Group>
      <input
        id={props.id}
        type="range"
        min="0"
        max={String(steps().length - 1)}
        step="1"
        value={String(position())}
        aria-valuetext={step()}
        aria-describedby={props.about}
        style={{ width: "100%", height: controlSize, margin: 0 }}
        onInput={(event) => {
          const chosen = steps()[Number(event.currentTarget.value)];
          const isCustom = props.kind.free !== false && chosen === customChoice;
          setCustomChosen(isCustom);
          if (!isCustom) props.onChange(props.spec.name, chosen);
        }}
      />
      <Show when={props.kind.free !== false && customChosen()}>
        <FreeField {...props} free={props.kind.free} shows={custom()} />
      </Show>
    </Stack>
  );
}

function colorParts(value: unknown, palettes: readonly string[]) {
  if (typeof value !== "string") return { palette: undefined, shade: undefined };
  const at = value.lastIndexOf(".");
  const palette = at < 0 ? value : value.slice(0, at);
  return palettes.includes(palette)
    ? { palette, shade: at < 0 ? undefined : value.slice(at + 1) }
    : { palette: undefined, shade: undefined };
}

function ColorControl(props: KindProps<"color">) {
  const resets = useContext(ResetCount);
  const group = createUniqueId();
  const shadeId = createUniqueId();
  const parts = () => colorParts(props.value, props.kind.palettes);
  const custom = () => props.value !== undefined && parts().palette === undefined;
  const [customChosen, setCustomChosen] = createSignal(() => {
    resets();
    return custom();
  });
  const isChosen = (choice: string) => {
    if (choice === customChoice) return custom() || customChosen();
    if (customChosen()) return false;
    return choice === unsetLabel ? props.value === undefined : parts().palette === choice;
  };
  const choose = (choice: string) => {
    setCustomChosen(choice === customChoice);
    if (choice === customChoice) return;
    const shade = parts().shade;
    props.onChange(
      props.spec.name,
      choice === unsetLabel ? undefined : shade === undefined ? choice : `${choice}.${shade}`,
    );
  };
  const radio = (choice: string, swatch: boolean) => (
    <Box
      component="input"
      type="radio"
      name={group}
      value={choice}
      aria-label={choice}
      title={swatch ? choice : undefined}
      checked={isChosen(choice)}
      bg={swatch ? choice : undefined}
      bdrs={swatch ? "xl" : undefined}
      style={{
        ...squareControl,
        ...(swatch
          ? {
              appearance: "none",
              "box-shadow": isChosen(choice) ? `${swatchEdge}, ${swatchRing}` : swatchEdge,
            }
          : {}),
      }}
      onChange={() => choose(choice)}
    />
  );
  return (
    <Box component="fieldset" aria-describedby={props.about} m={0} p={0} bd="none" miw={0}>
      <Legend spec={props.spec} />
      <Group gap={8} mt={4}>
        <Group gap={2} wrap="nowrap">
          {radio(unsetLabel, false)}
          <Box component="span" fz="xs" c="text" aria-hidden="true">
            {unsetLabel}
          </Box>
        </Group>
        <For each={props.kind.palettes}>{(palette) => radio(palette, true)}</For>
        <Group gap={2} wrap="nowrap">
          {radio(customChoice, false)}
          <Box component="span" fz="xs" c="text" aria-hidden="true">
            {customChoice}
          </Box>
        </Group>
      </Group>
      <Show when={parts().palette !== undefined && props.kind.shades.length > 0}>
        <Stack gap={2} mt={4}>
          <Box component="label" for={shadeId} fz="xs" c="text">
            {`${props.spec.name} ${shadeSuffix}`}
          </Box>
          <Box
            component="select"
            id={shadeId}
            fz="sm"
            h={controlSize}
            style={inheritedFont}
            onChange={(event: Event & { currentTarget: HTMLSelectElement }) => {
              const shade = event.currentTarget.value;
              const palette = parts().palette;
              if (palette === undefined) return;
              props.onChange(props.spec.name, shade.length === 0 ? palette : `${palette}.${shade}`);
            }}
          >
            <option value="" selected={parts().shade === undefined}>
              {unsetLabel}
            </option>
            <For each={props.kind.shades}>
              {(shade) => (
                <option value={shade} selected={parts().shade === shade}>
                  {shade}
                </option>
              )}
            </For>
          </Box>
        </Stack>
      </Show>
      <Show when={custom() || customChosen()}>
        <FreeField {...props} free="text" shows={custom()} />
      </Show>
    </Box>
  );
}

function TextControl(props: KindProps<"text" | "number">) {
  const [draft, setDraft] = createSignal(() => shown(current(props)));
  return (
    <Stack gap={4}>
      <Label for={props.id} spec={props.spec}>
        {props.spec.name}
      </Label>
      <Box
        component="input"
        id={props.id}
        aria-describedby={props.about}
        type={props.kind.kind === "number" ? "number" : "text"}
        fz="sm"
        h={controlSize}
        miw={0}
        style={inheritedFont}
        value={draft()}
        onInput={(event: InputEvent & { currentTarget: HTMLInputElement }) => {
          const field = event.currentTarget;
          const text = field.value;
          if (props.kind.kind === "text") {
            setDraft(text);
            props.onChange(props.spec.name, text);
            return;
          }
          const number = freeValue(text, "number");
          if (text.length > 0 && number === undefined) {
            field.value = draft();
            return;
          }
          setDraft(text);
          props.onChange(props.spec.name, number);
        }}
      />
    </Stack>
  );
}

function parsed(text: string): { readonly value?: Value; readonly error?: string } {
  if (text.trim().length === 0) return {};
  try {
    const value: unknown = JSON.parse(text);
    return isValue(value) && typeof value === "object"
      ? { value }
      : { error: "Write a JSON object or list." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

function JsonControl(props: KindProps<"json">) {
  const errorId = createUniqueId();
  const [draft, setDraft] = createSignal(() =>
    props.value === undefined ? "" : JSON.stringify(props.value),
  );
  const error = () => parsed(draft()).error;
  return (
    <Stack gap={4}>
      <Label for={props.id} spec={props.spec}>
        {props.spec.name}
      </Label>
      <Box
        component="textarea"
        id={props.id}
        fz="sm"
        ff={monospace}
        rows={2}
        miw={0}
        value={draft()}
        aria-invalid={error() ? "true" : undefined}
        aria-describedby={error() ? `${props.about} ${errorId}` : props.about}
        onInput={(event: InputEvent & { currentTarget: HTMLTextAreaElement }) => {
          const text = event.currentTarget.value;
          setDraft(text);
          const read = parsed(text);
          if (read.error === undefined) props.onChange(props.spec.name, read.value);
        }}
      />
      <Show when={error()}>
        {(message) => (
          <Box id={errorId} fz="xs" c="error">
            {message()}
          </Box>
        )}
      </Show>
    </Stack>
  );
}

function FixedProp(props: ControlProps) {
  return (
    <Box fz="sm" c="text" style={{ "overflow-wrap": "anywhere" }}>
      <Box component="span" fw="600" ff={monospace}>
        {props.spec.name}
      </Box>{" "}
      <Box component="span" ff={monospace}>
        {props.spec.type}
      </Box>
    </Box>
  );
}

/**
 * The control of one prop, named after it and described by its type and description, which the
 * label also shows as a tooltip.
 */
export function ControlOf(props: ControlProps) {
  const id = createUniqueId();
  const about = createUniqueId();
  const drawn = () => {
    const kind = kindOf(props.spec);
    switch (kind.kind) {
      case "switch":
        return <SwitchControl {...props} kind={kind} id={id} about={about} />;
      case "segmented":
        return <SegmentedControl {...props} kind={kind} id={id} about={about} />;
      case "select":
        return <SelectControl {...props} kind={kind} id={id} about={about} />;
      case "scale":
        return <ScaleControl {...props} kind={kind} id={id} about={about} />;
      case "color":
        return <ColorControl {...props} kind={kind} id={id} about={about} />;
      case "text":
      case "number":
        return <TextControl {...props} kind={kind} id={id} about={about} />;
      case "json":
        return <JsonControl {...props} kind={kind} id={id} about={about} />;
      case "fixed":
        return <FixedProp {...props} />;
    }
  };
  return (
    <Box miw={0} pos="relative">
      {drawn()}
      <Box component="span" id={about} style={visuallyHidden}>
        {aboutOf(props.spec)}
      </Box>
    </Box>
  );
}
