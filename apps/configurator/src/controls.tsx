import type { JSX } from "@solidjs/web";
import { Box, Group, Stack } from "@solix/core";
import { createSignal, createUniqueId, For, Show } from "solid-js";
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
};

/** The word a control shows for a prop left unset, which then takes the component's own value. */
export const unsetLabel = "default";
/** The name of the field beside a slider or swatches that takes any other value. */
export const customSuffix = "custom value";
/** The name of the shade select beside the swatches. */
export const shadeSuffix = "shade";
/** The choice, among swatches or a slider's steps, that takes a value they do not offer. */
export const customColor = "custom";

const controlSize = "1.5rem";
const swatchSize = "1.5rem";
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

function Label(props: { readonly for: string; readonly children: JSX.Element }) {
  return (
    <Box component="label" for={props.for} fz="sm" fw="600" c="text" ff="monospace">
      {props.children}
    </Box>
  );
}

function Legend(props: { readonly children: JSX.Element }) {
  return (
    <Box component="legend" fz="sm" fw="600" c="text" ff="monospace" p={0}>
      {props.children}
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
        checked={checked()}
        style={{ width: controlSize, height: controlSize, margin: 0, "flex-shrink": 0 }}
        onChange={(event) => props.onChange(props.spec.name, event.currentTarget.checked)}
      />
      <Label for={props.id}>{props.spec.name}</Label>
    </Group>
  );
}

function current(props: ControlProps): unknown {
  return props.value ?? props.spec.defaultValue;
}

function SegmentedControl(props: KindProps<"segmented">) {
  const group = createUniqueId();
  const choices = (): readonly (Literal | undefined)[] =>
    canBeUnset(props.spec) ? [undefined, ...props.kind.options] : props.kind.options;
  return (
    <Box component="fieldset" m={0} p={0} bd="none" miw={0}>
      <Legend>{props.spec.name}</Legend>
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
                  style={{ width: controlSize, height: controlSize, margin: 0, "flex-shrink": 0 }}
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
      <Label for={props.id}>{props.spec.name}</Label>
      <Box
        component="select"
        id={props.id}
        fz="sm"
        h={controlSize}
        miw={0}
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
        value={props.shows ? shown(props.value) : ""}
        onChange={(event: Event & { currentTarget: HTMLInputElement }) =>
          props.onChange(props.spec.name, freeValue(event.currentTarget.value, props.free))
        }
      />
    </Stack>
  );
}

function ScaleControl(props: KindProps<"scale">) {
  const custom = () =>
    props.value !== undefined && !props.kind.steps.includes(props.value as string);
  const [customChosen, setCustomChosen] = createSignal(() => custom());
  const steps = (): readonly (string | undefined)[] => [
    ...(canBeUnset(props.spec) ? [undefined] : []),
    ...props.kind.steps,
    ...(props.kind.free === false ? [] : [customColor]),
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
        <Label for={props.id}>{props.spec.name}</Label>
        <Box component="span" fz="sm" c="text" ff="monospace">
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
        style={{ width: "100%", height: controlSize, margin: 0 }}
        onInput={(event) => {
          const chosen = steps()[Number(event.currentTarget.value)];
          const isCustom = props.kind.free !== false && chosen === customColor;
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
  const group = createUniqueId();
  const shadeId = createUniqueId();
  const parts = () => colorParts(props.value, props.kind.palettes);
  const custom = () => props.value !== undefined && parts().palette === undefined;
  const [customChosen, setCustomChosen] = createSignal(() => custom());
  const choices = () => [unsetLabel, ...props.kind.palettes, customColor];
  const isChosen = (choice: string) => {
    if (choice === customColor) return custom() || customChosen();
    if (customChosen()) return false;
    return choice === unsetLabel ? props.value === undefined : parts().palette === choice;
  };
  const choose = (choice: string) => {
    setCustomChosen(choice === customColor);
    if (choice === customColor) return;
    const shade = parts().shade;
    props.onChange(
      props.spec.name,
      choice === unsetLabel ? undefined : shade === undefined ? choice : `${choice}.${shade}`,
    );
  };
  return (
    <Box component="fieldset" m={0} p={0} bd="none" miw={0}>
      <Legend>{props.spec.name}</Legend>
      <Group gap={6} mt={4}>
        <For each={choices()}>
          {(choice) => {
            const id = createUniqueId();
            const palette = choice === unsetLabel || choice === customColor ? undefined : choice;
            return (
              <Group gap={2} wrap="nowrap">
                <input
                  id={id}
                  type="radio"
                  name={group}
                  value={choice}
                  aria-label={choice}
                  checked={isChosen(choice)}
                  style={{ width: controlSize, height: controlSize, margin: 0, "flex-shrink": 0 }}
                  onChange={() => choose(choice)}
                />
                <Show
                  when={palette}
                  fallback={
                    <Box component="label" for={id} fz="xs" c="text">
                      {choice}
                    </Box>
                  }
                >
                  {(named) => (
                    <Box
                      component="label"
                      for={id}
                      title={named()}
                      w={swatchSize}
                      h={swatchSize}
                      bdrs="xl"
                      bg={named()}
                      bd="1px solid var(--solix-color-border)"
                    />
                  )}
                </Show>
              </Group>
            );
          }}
        </For>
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
  const [draft, setDraft] = createSignal(() => shown(props.value));
  return (
    <Stack gap={4}>
      <Label for={props.id}>{props.spec.name}</Label>
      <Box
        component="input"
        id={props.id}
        type={props.kind.kind === "number" ? "number" : "text"}
        fz="sm"
        h={controlSize}
        miw={0}
        value={draft()}
        onInput={(event: InputEvent & { currentTarget: HTMLInputElement }) => {
          const text = event.currentTarget.value;
          setDraft(text);
          props.onChange(
            props.spec.name,
            props.kind.kind === "number" ? freeValue(text, "number") : text,
          );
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
  const [error, setError] = createSignal("");
  return (
    <Stack gap={4}>
      <Label for={props.id}>{props.spec.name}</Label>
      <Box
        component="textarea"
        id={props.id}
        fz="sm"
        ff="monospace"
        rows={2}
        miw={0}
        value={draft()}
        aria-invalid={error() ? "true" : undefined}
        aria-describedby={error() ? errorId : undefined}
        onInput={(event: InputEvent & { currentTarget: HTMLTextAreaElement }) => {
          const text = event.currentTarget.value;
          setDraft(text);
          const read = parsed(text);
          setError(read.error ?? "");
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
    <Box fz="sm" c="text">
      <Box component="span" fw="600" ff="monospace">
        {props.spec.name}
      </Box>{" "}
      <Box component="span" ff="monospace">
        {props.spec.type}
      </Box>
    </Box>
  );
}

function About(props: { readonly spec: PropSpec; readonly children: JSX.Element }) {
  const [open, setOpen] = createSignal(false);
  const id = createUniqueId();
  return (
    <Stack gap={2}>
      <Group gap="xs" wrap="nowrap" align="flex-start" justify="space-between">
        <Box flex="1 1 auto" miw={0}>
          {props.children}
        </Box>
        <Box
          component="button"
          type="button"
          aria-label={`About ${props.spec.name}`}
          aria-expanded={open() ? "true" : "false"}
          aria-controls={id}
          miw={controlSize}
          h={controlSize}
          p={0}
          fz="xs"
          bdrs="xl"
          bd="1px solid var(--solix-color-border)"
          bg="surface"
          c="text"
          onClick={() => setOpen((was) => !was)}
        >
          ?
        </Box>
      </Group>
      <Box id={id} hidden={!open()} fz="xs" c="text">
        <Box component="span" ff="monospace">
          {props.spec.type}
        </Box>
        <Show when={props.spec.description}>{(description) => <Box>{description()}</Box>}</Show>
      </Box>
    </Stack>
  );
}

/** The control of one prop, named after it, with a toggle that tells its type and description. */
export function ControlOf(props: ControlProps) {
  const id = createUniqueId();
  const kind = () => kindOf(props.spec);
  const drawn = () => {
    const chosen = kind();
    switch (chosen.kind) {
      case "switch":
        return <SwitchControl {...props} kind={chosen} id={id} />;
      case "segmented":
        return <SegmentedControl {...props} kind={chosen} id={id} />;
      case "select":
        return <SelectControl {...props} kind={chosen} id={id} />;
      case "scale":
        return <ScaleControl {...props} kind={chosen} id={id} />;
      case "color":
        return <ColorControl {...props} kind={chosen} id={id} />;
      case "text":
      case "number":
        return <TextControl {...props} kind={chosen} id={id} />;
      case "json":
        return <JsonControl {...props} kind={chosen} id={id} />;
      case "fixed":
        return <FixedProp {...props} />;
    }
  };
  return <About spec={props.spec}>{drawn()}</About>;
}
