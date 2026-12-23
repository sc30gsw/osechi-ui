import { Box, Group, Stack } from "@osechi/core";
import {
  createContext,
  createEffect,
  createSignal,
  createUniqueId,
  For,
  onCleanup,
  Show,
  useContext,
} from "solid-js";
import { isServer } from "@solidjs/web";
import { isValue, sameValue } from "#/src/element.ts";
import { refusalOf } from "#/src/entries.ts";
import { canBeUnset, kindOf } from "#/src/kind-of.ts";
import type { ControlKind, Entries, Literal, FreeEntry, PropSpec, Value } from "#/src/spec.ts";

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

export const unsetLabel = "default";
export const customSuffix = "custom value";
export const shadeSuffix = "shade";
export const customChoice = "custom";
const fallbackUnsetLabel = "unset";

export const ResetCount = createContext<() => number>(() => 0);

export const ReportPendingEdit = createContext<(id: string, pending: boolean) => void>(() => {});

function reportPending(id: string, pending: () => boolean): void {
  const report = useContext(ReportPendingEdit);
  if (isServer) return;
  createEffect(pending, (isPending) => report(id, isPending));
  onCleanup(() => report(id, false));
}

export const textFont = "var(--osechi-font-family)";
export const monospace = "var(--osechi-font-family-monospace)";
const controlSize = "1.5rem";
export const squareControl = {
  width: controlSize,
  height: controlSize,
  margin: 0,
  "flex-shrink": 0,
  font: "inherit",
} as const;
export const inheritedFont = { font: "inherit" } as const;
const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  "white-space": "nowrap",
} as const;
const swatchRing = "0 0 0 2px var(--osechi-color-surface), 0 0 0 4px var(--osechi-color-text)";
const swatchEdge = "inset 0 0 0 1px var(--osechi-color-muted)";
const numeric = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
const partialNumber = /^-?(?:\d+\.?|\.\d*)?$/;

function shown(value: unknown): string {
  if (value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

function freeValue(text: string, free: FreeEntry): Value | undefined {
  if (text.length === 0) return undefined;
  if (free === "number") {
    if (!numeric.test(text)) return undefined;
    const parsedNumber = Number(text);
    return Number.isFinite(parsedNumber) ? parsedNumber : undefined;
  }
  if (free === "text-or-number" && numeric.test(text)) {
    const parsedNumber = Number(text);
    if (Number.isFinite(parsedNumber)) return parsedNumber;
  }
  return text;
}

function current(props: ControlProps): unknown {
  return props.value ?? props.spec.defaultValue;
}

function createOwnState<T>(
  value: () => unknown,
  derive: () => T,
  same: (a: unknown, b: unknown) => boolean = Object.is,
) {
  const resets = useContext(ResetCount);
  const pending: unknown[] = [];
  let seenResets: number | undefined;
  const [state, setState] = createSignal<T>((prev) => {
    const reset = resets();
    const currentValue = value();
    const derived = derive();
    if (seenResets !== undefined && reset !== seenResets) {
      seenResets = reset;
      pending.length = 0;
      return derived;
    }
    seenResets = reset;
    const at = pending.findIndex((sent) => same(sent, currentValue));
    if (prev !== undefined && at >= 0) {
      pending.splice(0, at + 1);
      return prev;
    }
    pending.length = 0;
    return derived;
  });
  return {
    get: state,
    set: setState,
    markOwn: (next: Value | undefined) => {
      pending.push(next);
    },
    clearOwn: () => {
      pending.length = 0;
    },
  };
}

function createCustomMode(value: () => unknown, isCustom: () => boolean) {
  const state = createOwnState(value, isCustom);
  return {
    chosen: state.get,
    choose: (custom: boolean) => {
      state.clearOwn();
      state.set(custom);
    },
    markOwn: state.markOwn,
    clearOwn: state.clearOwn,
  };
}

export function aboutOf(spec: PropSpec): string {
  return spec.description ? `${spec.type}. ${spec.description}` : spec.type;
}

function Label(props: { readonly for: string; readonly spec: PropSpec }) {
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
      {props.spec.name}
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
  const checked = () => current(props) === true;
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
      <Label for={props.id} spec={props.spec} />
    </Group>
  );
}

function SegmentedControl(props: KindProps<"segmented">) {
  const group = createUniqueId();
  const unsetText = () =>
    props.kind.options.includes(unsetLabel) ? fallbackUnsetLabel : unsetLabel;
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
                  value={String(option ?? unsetText())}
                  checked={current(props) === option}
                  style={squareControl}
                  onChange={() => props.onChange(props.spec.name, option)}
                />
                <Box component="label" for={id} fz="sm" c="text">
                  {String(option ?? unsetText())}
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
      <Label for={props.id} spec={props.spec} />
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

function DraftInput(props: {
  readonly id: string;
  readonly name: string;
  readonly value: unknown;
  readonly free: FreeEntry;
  readonly ariaDescribedBy?: string;
  readonly allowEmptyText?: boolean;
  readonly allowEmptyNumberOnBlur?: boolean;
  readonly derive: () => string;
  readonly onChange: (name: string, value: Value | undefined) => void;
  readonly onOwnChange?: (value: Value | undefined) => void;
  readonly onOwnBlur?: () => void;
}) {
  const draft = createOwnState(
    () => props.value,
    () => props.derive(),
  );
  const commit = (text: string, next: Value | undefined) => {
    draft.markOwn(next);
    props.onOwnChange?.(next);
    draft.set(text);
    props.onChange(props.name, next);
  };
  return (
    <Box
      component="input"
      id={props.id}
      aria-describedby={props.ariaDescribedBy}
      type={props.free === "number" ? "number" : "text"}
      fz="sm"
      h={controlSize}
      miw={0}
      style={inheritedFont}
      value={draft.get()}
      onBlur={(event: FocusEvent & { currentTarget: HTMLInputElement }) => {
        draft.clearOwn();
        props.onOwnBlur?.();
        if (props.free === "number") {
          const field = event.currentTarget;
          const emptyInvalid = !props.allowEmptyNumberOnBlur && field.value.length === 0;
          const badText = field.value.length > 0 && freeValue(field.value, "number") === undefined;
          if (field.validity.badInput || emptyInvalid || badText) {
            const fallback = props.derive();
            field.value = fallback;
            draft.set(fallback);
          }
        }
      }}
      onInput={(event: InputEvent & { currentTarget: HTMLInputElement }) => {
        const field = event.currentTarget;
        const text = field.value;
        if (props.free === "number") {
          if (field.validity.badInput) return;
          const next = freeValue(text, "number");
          if (text.length > 0 && next === undefined) {
            if (partialNumber.test(text)) draft.set(text);
            else field.value = draft.get();
            return;
          }
          commit(text, next);
          return;
        }
        commit(text, props.allowEmptyText && text.length === 0 ? "" : freeValue(text, props.free));
      }}
    />
  );
}

function FreeField(
  props: ControlProps & {
    readonly free: FreeEntry;
    readonly shows: boolean;
    readonly onOwnChange?: (value: Value | undefined) => void;
    readonly onOwnBlur?: () => void;
  },
) {
  const id = createUniqueId();
  return (
    <Stack gap={2}>
      <Box component="label" for={id} fz="xs" c="text">
        {`${props.spec.name} ${customSuffix}`}
      </Box>
      <DraftInput
        id={id}
        name={props.spec.name}
        value={props.value}
        free={props.free}
        allowEmptyNumberOnBlur
        derive={() => (props.shows ? shown(props.value) : "")}
        onChange={props.onChange}
        onOwnChange={props.onOwnChange}
        onOwnBlur={props.onOwnBlur}
      />
    </Stack>
  );
}

function ScaleControl(props: KindProps<"scale">) {
  const custom = () =>
    props.value !== undefined && !props.kind.steps.includes(props.value as string);
  const mode = createCustomMode(() => props.value, custom);
  reportPending(props.id, () => mode.chosen() !== custom());
  const steps = (): readonly (string | undefined)[] => [
    ...(canBeUnset(props.spec) ? [undefined] : []),
    ...props.kind.steps,
    ...(props.kind.free === false ? [] : [customChoice]),
  ];
  const position = () => {
    if (mode.chosen()) return steps().length - 1;
    const at = steps().indexOf(current(props) as string);
    return at < 0 ? 0 : at;
  };
  const step = () => steps()[position()] ?? unsetLabel;
  return (
    <Stack gap={4}>
      <Group gap="xs" justify="space-between" wrap="nowrap">
        <Label for={props.id} spec={props.spec} />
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
          mode.choose(isCustom);
          if (!isCustom) props.onChange(props.spec.name, chosen);
        }}
      />
      <Show when={props.kind.free !== false && mode.chosen()}>
        <FreeField
          {...props}
          free={props.kind.free}
          shows={custom()}
          onOwnChange={mode.markOwn}
          onOwnBlur={mode.clearOwn}
        />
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
  const defaultId = createUniqueId();
  const customId = createUniqueId();
  const shadeId = createUniqueId();
  const parts = () => colorParts(props.value, props.kind.palettes);
  const custom = () => props.value !== undefined && parts().palette === undefined;
  const mode = createCustomMode(() => props.value, custom);
  reportPending(props.id, () => mode.chosen() !== custom());
  const isChosen = (choice: string) => {
    if (choice === customChoice) return mode.chosen();
    if (mode.chosen()) return false;
    return choice === unsetLabel ? props.value === undefined : parts().palette === choice;
  };
  const choose = (choice: string) => {
    mode.choose(choice === customChoice);
    if (choice === customChoice) return;
    const shade = parts().shade;
    props.onChange(
      props.spec.name,
      choice === unsetLabel ? undefined : shade === undefined ? choice : `${choice}.${shade}`,
    );
  };
  const radio = (choice: string, swatch: boolean, id?: string) => (
    <Box
      component="input"
      id={id}
      type="radio"
      name={group}
      value={choice}
      aria-label={id === undefined ? choice : undefined}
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
          {radio(unsetLabel, false, defaultId)}
          <Box component="label" for={defaultId} fz="xs" c="text">
            {unsetLabel}
          </Box>
        </Group>
        <For each={props.kind.palettes}>{(palette) => radio(palette, true)}</For>
        <Group gap={2} wrap="nowrap">
          {radio(customChoice, false, customId)}
          <Box component="label" for={customId} fz="xs" c="text">
            {customChoice}
          </Box>
        </Group>
      </Group>
      <Show when={!mode.chosen() && parts().palette !== undefined && props.kind.shades.length > 0}>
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
      <Show when={mode.chosen()}>
        <FreeField
          {...props}
          free="text"
          shows={custom()}
          onOwnChange={mode.markOwn}
          onOwnBlur={mode.clearOwn}
        />
      </Show>
    </Box>
  );
}

function TextControl(props: KindProps<"text" | "number">) {
  return (
    <Stack gap={4}>
      <Label for={props.id} spec={props.spec} />
      <DraftInput
        id={props.id}
        name={props.spec.name}
        value={props.value}
        free={props.kind.kind === "number" ? "number" : "text"}
        ariaDescribedBy={props.about}
        allowEmptyText
        derive={() => shown(current(props))}
        onChange={props.onChange}
      />
    </Stack>
  );
}

function parsed(
  text: string,
  entries: Entries | undefined,
): { readonly value?: Value; readonly error?: string } {
  if (text.trim().length === 0) return {};
  try {
    const value: unknown = JSON.parse(text);
    if (entries !== undefined) {
      const error = refusalOf(entries, value);
      if (error !== undefined) return { error };
    }
    return isValue(value) && typeof value === "object"
      ? { value }
      : { error: "Write a JSON object or list." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

function JsonControl(props: KindProps<"json">) {
  const errorId = createUniqueId();
  const draft = createOwnState(
    () => props.value,
    () => (props.value === undefined ? "" : JSON.stringify(props.value)),
    sameValue,
  );
  const error = () => parsed(draft.get(), props.kind.entries).error;
  reportPending(props.id, () => {
    const message = error();
    return message !== undefined;
  });
  return (
    <Stack gap={4}>
      <Label for={props.id} spec={props.spec} />
      <Box
        component="textarea"
        id={props.id}
        fz="sm"
        ff={monospace}
        rows={2}
        miw={0}
        value={draft.get()}
        aria-invalid={error() ? "true" : undefined}
        aria-describedby={error() ? `${props.about} ${errorId}` : props.about}
        onBlur={() => draft.clearOwn()}
        onInput={(event: InputEvent & { currentTarget: HTMLTextAreaElement }) => {
          const text = event.currentTarget.value;
          const read = parsed(text, props.kind.entries);
          if (read.error === undefined) draft.markOwn(read.value);
          draft.set(text);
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
