import {
  FloatingIndicator,
  Group,
  Input,
  OsechiProvider,
  Pill,
  PillsInput,
  Stack,
  TextInput,
  type TextInputProps,
} from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import {
  stylesContextFields,
  stylesContextSectionId,
  stylesContextSwitches,
  stylesContextTestIds,
} from "#/src/sections/styles-context-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const days = ["Monday", "Tuesday", "Wednesday"] as const;
const ranges = ["Day", "Month"] as const;
const line = "0.25rem solid var(--osechi-color-blue-6)";

const lineBesideText = ((_theme, _props, context) => ({
  input: {
    "border-top": context?.offsetTop ? line : undefined,
    "border-bottom": context?.offsetBottom ? line : undefined,
  },
})) satisfies TextInputProps["styles"];

const FixedField = TextInput.withProps({ styles: lineBesideText });

export function StylesContextSection() {
  const [third, setThird] = createSignal(false);
  const [large, setLarge] = createSignal(false);
  const [inField, setInField] = createSignal(false);
  const [range, setRange] = createSignal<(typeof ranges)[number]>("Day");
  const [error, setError] = createSignal<string>();
  const [parent, setParent] = createSignal<HTMLElement>();
  const [controls, setControls] = createSignal<Partial<Record<string, HTMLElement>>>({});
  const pills = () => (
    <Pill.Group
      size={large() ? "xl" : "sm"}
      data-testid={stylesContextTestIds.pills}
      styles={(_theme, _props, { withinInput }) => ({
        root: { outline: withinInput ? "2px dashed var(--osechi-color-blue-6)" : undefined },
      })}
    >
      <For each={["Tea", "Rice"]}>
        {(name) => (
          <Pill
            classes={(_theme, _props, { size, withinInput }) => ({
              root: `takes-${size} ${withinInput ? "in-a-field" : "alone"}`,
            })}
            styles={(_theme, _props, { size }) => ({
              root: { "text-transform": size === "xl" ? "uppercase" : undefined },
            })}
          >
            {name}
          </Pill>
        )}
      </For>
    </Pill.Group>
  );
  return (
    <section id={stylesContextSectionId} aria-label="Styles context">
      <h2>Styles context</h2>
      <Stack>
        <button type="button" onClick={() => setThird((on) => !on)}>
          {stylesContextSwitches.child}
        </button>
        <Group
          grow
          data-testid={stylesContextTestIds.group}
          vars={(_theme, _props, { childWidth }) => ({ root: { "--one-child": childWidth } })}
          styles={{
            root: {
              background:
                "linear-gradient(var(--osechi-color-blue-6), var(--osechi-color-blue-6)) left bottom / var(--one-child) 0.25rem no-repeat",
              "padding-bottom": "1.25rem",
            },
          }}
        >
          <For each={days.slice(0, third() ? 3 : 2)}>{(day) => <button>{day}</button>}</For>
        </Group>

        <button type="button" onClick={() => setLarge((on) => !on)}>
          {stylesContextSwitches.large}
        </button>
        <button type="button" onClick={() => setInField((on) => !on)}>
          {stylesContextSwitches.field}
        </button>
        <Show when={inField()} fallback={pills()}>
          <PillsInput size={large() ? "xl" : "sm"}>{pills()}</PillsInput>
        </Show>

        <div ref={setParent} style={{ position: "relative", display: "flex", gap: "1rem" }}>
          <For each={ranges}>
            {(name) => (
              <button
                type="button"
                ref={(element) => {
                  setControls((known) => ({ ...known, [name]: element }));
                }}
                onClick={() => setRange(name)}
              >
                {name}
              </button>
            )}
          </For>
          <FloatingIndicator
            target={controls()[range()]}
            parent={parent()}
            data-testid={stylesContextTestIds.indicator}
            styles={(_theme, _props, { shouldReduceMotion }) => ({
              root: {
                outline: `3px ${shouldReduceMotion ? "dashed" : "solid"} var(--osechi-color-blue-6)`,
              },
            })}
          />
        </div>

        <button
          type="button"
          onClick={() => setError((shown) => (shown === undefined ? "Too short" : undefined))}
        >
          {stylesContextSwitches.error}
        </button>
        <Input.Wrapper
          label={stylesContextFields.given}
          description="Text above the field"
          error={error()}
        >
          <Input styles={lineBesideText} />
        </Input.Wrapper>
        <OsechiProvider
          theme={{ components: { TextInput: TextInput.extend({ styles: lineBesideText }) } }}
          withCssVariables={false}
        >
          <TextInput
            label={stylesContextFields.theme}
            description="Text above the field"
            error={error()}
          />
        </OsechiProvider>
        <FixedField label={stylesContextFields.fixed} error={error()} />
      </Stack>
    </section>
  );
}

placeOnPage(StylesContextSection, 221);
