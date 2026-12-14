import { Accordion, Box, Flex, SimpleGrid, Stack } from "@osechi/core";
import {
  type Component,
  createMemo,
  createSignal,
  createStore,
  createUniqueId,
  dynamicComponent,
  For,
  Show,
} from "solid-js";
import { CodeView } from "#/src/code-view.tsx";
import { ControlOf, PendingEdits, ResetCount, squareControl, textFont } from "#/src/controls.tsx";
import { argSpecsOf, elementOf, propsOf, sameValue } from "#/src/element.ts";
import { firstProps, groupsOf } from "#/src/groups.ts";
import { kindOf } from "#/src/kind-of.ts";
import { snippetTokens } from "#/src/print-element.ts";
import type { ConfiguratorInput, Element, PropSpec, Renders, Value, Values } from "#/src/spec.ts";

export type ConfiguratorProps = {
  readonly input: ConfiguratorInput;
  readonly values: Values;
  readonly onChange: (name: string, value: Value | undefined) => void;
  readonly onReset: () => void;
  /** Lets the reader show the preview in the light or dark scheme apart from the page's. */
  readonly schemeSwitch?: boolean;
};

export const previewLabel = "Preview";
export const schemeLabel = "Preview scheme";
export const groupsAttribute = "data-prop-groups";
const schemes = ["page", "light", "dark"] as const;
type PreviewScheme = (typeof schemes)[number];

function givenValues(render: Renders): Component<Values> {
  return render as Component<Values>;
}

function effective(spec: PropSpec, values: Values): unknown {
  const value = values[spec.name];
  return value === undefined ? spec.defaultValue : value;
}

function SchemeSwitch(props: {
  readonly scheme: PreviewScheme;
  readonly onScheme: (scheme: PreviewScheme) => void;
}) {
  const group = createUniqueId();
  return (
    <Box component="fieldset" m={0} p={0} bd="none">
      <Box component="legend" fz="xs" c="text">
        {schemeLabel}
      </Box>
      <Flex gap="sm" wrap="wrap">
        <For each={schemes}>
          {(scheme) => {
            const id = createUniqueId();
            return (
              <Flex gap={4} align="center">
                <input
                  id={id}
                  type="radio"
                  name={group}
                  value={scheme}
                  aria-label={`${scheme} scheme`}
                  checked={props.scheme === scheme}
                  style={squareControl}
                  onChange={() => props.onScheme(scheme)}
                />
                <Box component="label" for={id} fz="xs" c="text">
                  {scheme}
                </Box>
              </Flex>
            );
          }}
        </For>
      </Flex>
    </Box>
  );
}

type PreviewOfProps = {
  readonly input: ConfiguratorInput;
  readonly element: Element;
  readonly onChange?: (name: string, value: Value | undefined) => void;
};

export function PreviewOf(props: PreviewOfProps) {
  const Shown = dynamicComponent(() =>
    givenValues(props.input.scene?.render ?? props.input.component),
  );
  const close = () => {
    if (props.element.props.some(([name, value]) => name === "opened" && value === true)) {
      props.onChange?.("opened", false);
    }
  };
  const [shownProps] = createStore(() => {
    const base = propsOf(props.element);
    return props.onChange !== undefined && props.input.props.some(({ name }) => name === "opened")
      ? { ...base, onClose: close }
      : base;
  });
  const remountKey = () => {
    const pair = props.element.props.find(([name]) => name === "defaultValue");
    return pair === undefined ? "kept" : `defaultValue ${JSON.stringify(pair[1])}`;
  };
  return (
    <Show when={remountKey()} keyed>
      {(_key) => <Shown {...shownProps} />}
    </Show>
  );
}

/**
 * A component's prop configurator: its preview, a control for every public prop, and the code
 * that renders the preview. It holds no values of its own: the page binds `values` and the two
 * callbacks to its own state.
 */
export function Configurator(props: ConfiguratorProps) {
  const element = createMemo(() => elementOf(props.input, props.values));
  const tokens = createMemo(() => snippetTokens(props.input, element()));
  const [scheme, setScheme] = createSignal<PreviewScheme>("page");
  const args = createMemo(() => argSpecsOf(props.input));
  const first = createMemo(() => firstProps(props.input.props, props.input.first));
  const groups = createMemo(() => groupsOf(props.input.props, props.input.first));
  const changed = createMemo(
    () =>
      [...props.input.props, ...args()].filter(
        (spec) =>
          kindOf(spec).kind !== "fixed" &&
          !sameValue(effective(spec, props.values), effective(spec, props.input.initial)),
      ).length,
  );
  const [pendingEdits, setPendingEdits] = createSignal<ReadonlySet<string>>(new Set(), {
    ownedWrite: true,
  });
  const reportPending = (id: string, pending: boolean) => {
    setPendingEdits((edits) => {
      if (edits.has(id) === pending) return edits;
      const next = new Set(edits);
      if (pending) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  const resettable = () => changed() > 0 || pendingEdits().size > 0;
  const [resets, setResets] = createSignal(0);
  const reset = () => {
    setResets((count) => count + 1);
    props.onReset();
  };
  return (
    <PendingEdits value={reportPending}>
      <ResetCount value={resets}>
        <Box
          component="section"
          aria-label={`${props.input.name} configurator`}
          ff={textFont}
          bd="1px solid var(--osechi-color-border)"
          bdrs="md"
          bg="surface"
          c="text"
          style={{ overflow: "hidden" }}
        >
          <Flex wrap="wrap">
            <Stack flex="999 1 22rem" miw={0} gap={0}>
              <Box
                role="group"
                aria-label={previewLabel}
                data-color-scheme={scheme() === "page" ? undefined : scheme()}
                bg="body"
                c="text"
                p="xl"
                mih="10rem"
                display="flex"
                style={{ "align-items": "center", "justify-content": "center" }}
              >
                <PreviewOf input={props.input} element={element()} onChange={props.onChange} />
              </Box>
              <Show when={props.schemeSwitch === true}>
                <Box px="sm" py={6}>
                  <SchemeSwitch scheme={scheme()} onScheme={(next) => setScheme(next)} />
                </Box>
              </Show>
              <Box
                miw={0}
                bd="0 solid var(--osechi-color-border)"
                style={{ "border-top-width": "1px" }}
              >
                <CodeView
                  tokens={tokens()}
                  changed={changed()}
                  resettable={resettable()}
                  onReset={reset}
                />
              </Box>
            </Stack>
            <Box
              component="section"
              aria-label="Props"
              flex="1 1 15rem"
              miw={0}
              p="sm"
              bd="0 solid var(--osechi-color-border)"
              style={{
                "border-inline-start-width": "1px",
                "border-top-width": "1px",
                "margin-inline-start": "-1px",
                "margin-top": "-1px",
              }}
            >
              <Stack gap="sm">
                <SimpleGrid type="container" cols={{ base: 1, "22.5rem": 2 }} spacing="sm">
                  <For each={first()} keyed={(spec) => spec.name}>
                    {(spec) => (
                      <ControlOf
                        spec={spec()}
                        value={props.values[spec().name]}
                        onChange={props.onChange}
                      />
                    )}
                  </For>
                  <For each={args()} keyed={(spec) => spec.name}>
                    {(spec) => (
                      <ControlOf
                        spec={spec()}
                        value={props.values[spec().name]}
                        onChange={props.onChange}
                      />
                    )}
                  </For>
                </SimpleGrid>
                <Accordion multiple {...{ [groupsAttribute]: "" }}>
                  <For each={groups()} keyed={(group) => group.label}>
                    {(group) => (
                      <Accordion.Item value={group().label}>
                        <Accordion.Control>{`${group().label} (${group().props.length})`}</Accordion.Control>
                        <Accordion.Panel>
                          <SimpleGrid
                            type="container"
                            cols={{ base: 1, "22.5rem": 2 }}
                            spacing="sm"
                          >
                            <For each={group().props} keyed={(spec) => spec.name}>
                              {(spec) => (
                                <ControlOf
                                  spec={spec()}
                                  value={props.values[spec().name]}
                                  onChange={props.onChange}
                                />
                              )}
                            </For>
                          </SimpleGrid>
                        </Accordion.Panel>
                      </Accordion.Item>
                    )}
                  </For>
                </Accordion>
              </Stack>
            </Box>
          </Flex>
        </Box>
      </ResetCount>
    </PendingEdits>
  );
}

export type StandaloneConfiguratorProps = {
  readonly input: ConfiguratorInput;
  readonly schemeSwitch?: boolean;
  /** Told of each value the controls give, after the store takes it. */
  readonly onChange?: (name: string, value: Value | undefined) => void;
};

/** The configurator with its values in a store of its own, for a page with no other state. */
export function StandaloneConfigurator(props: StandaloneConfiguratorProps) {
  const [values, setValues] = createStore<Record<string, unknown>>(() => ({
    ...props.input.initial,
  }));
  return (
    <Configurator
      input={props.input}
      values={values}
      schemeSwitch={props.schemeSwitch}
      onChange={(name, value) => {
        setValues((draft) => {
          if (value === undefined) delete draft[name];
          else draft[name] = value;
        });
        props.onChange?.(name, value);
      }}
      onReset={() =>
        setValues((draft) => {
          for (const name of Object.keys(draft)) delete draft[name];
          Object.assign(draft, props.input.initial);
        })
      }
    />
  );
}
