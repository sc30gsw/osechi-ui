import { dynamic, type JSX } from "@solidjs/web";
import { Box, Disclosure, Flex, SimpleGrid, Stack } from "@solix/core";
import { type Component, createMemo, createStore, createUniqueId, For, Show } from "solid-js";
import { CodeView } from "#/src/code-view.tsx";
import { ControlOf } from "#/src/controls.tsx";
import { contentProp, elementOf, propsOf } from "#/src/element.ts";
import { firstProps, groupsOf } from "#/src/groups.ts";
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
const schemes = ["page", "light", "dark"] as const;
type PreviewScheme = (typeof schemes)[number];

/** A component of any props, given the props the configurator is set to. */
function givenValues(render: Renders): Component<Values> {
  return render as Component<Values>;
}

function contentSpec(input: ConfiguratorInput): PropSpec | undefined {
  if (input.scene !== undefined || typeof input.initial[contentProp] !== "string") return undefined;
  const declared = input.props.find(({ name }) => name === contentProp);
  return (
    declared ?? {
      name: contentProp,
      group: "Content",
      shared: false,
      type: "string",
      description: "The content the component renders.",
      required: false,
      control: { type: "text" },
      literals: [],
      open: "text",
    }
  );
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
                  checked={props.scheme === scheme}
                  style={{ width: "1.5rem", height: "1.5rem", margin: 0, "flex-shrink": 0 }}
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

export type PreviewOfProps = { readonly input: ConfiguratorInput; readonly element: Element };

/** What the preview renders: the component, or its scene, given the element's props. */
export function PreviewOf(props: PreviewOfProps) {
  const Shown = dynamic(() => givenValues(props.input.scene?.render ?? props.input.component));
  return <Shown {...propsOf(props.element)} />;
}

/**
 * A component's prop configurator: its preview, a control for every public prop, and the code
 * that renders the preview. It holds no values of its own: the page binds `values` and the two
 * callbacks to its own state.
 */
export function Configurator(props: ConfiguratorProps) {
  const element = createMemo(() => elementOf(props.input, props.values));
  const tokens = createMemo(() => snippetTokens(props.input, element()));
  const [view, setView] = createStore<{ scheme: PreviewScheme }>({ scheme: "page" });
  const content = () => contentSpec(props.input);
  const changed = () =>
    [...props.input.props.map(({ name }) => name), contentProp].filter(
      (name) => props.values[name] !== props.input.initial[name],
    ).length;
  const control = (spec: PropSpec): JSX.Element => (
    <ControlOf spec={spec} value={props.values[spec.name]} onChange={props.onChange} />
  );
  return (
    <Box
      component="section"
      aria-label={`${props.input.name} configurator`}
      bd="1px solid var(--solix-color-border)"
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
            data-color-scheme={view.scheme === "page" ? undefined : view.scheme}
            bg="body"
            c="text"
            p="xl"
            mih="10rem"
            display="flex"
            style={{ "align-items": "center", "justify-content": "center" }}
          >
            <PreviewOf input={props.input} element={element()} />
          </Box>
          <Show when={props.schemeSwitch === true}>
            <Box px="sm" py={6}>
              <SchemeSwitch
                scheme={view.scheme}
                onScheme={(scheme) => setView((draft) => void (draft.scheme = scheme))}
              />
            </Box>
          </Show>
        </Stack>
        <Box
          component="section"
          aria-label="Props"
          flex="1 0 15rem"
          miw={0}
          p="sm"
          bd="0 solid var(--solix-color-border)"
          style={{ "border-inline-start-width": "1px" }}
        >
          <Stack gap="sm">
            <SimpleGrid type="container" cols={{ base: 1, "22.5rem": 2 }} spacing="sm">
              <For each={firstProps(props.input.props, props.input.first)}>
                {(spec) => control(spec)}
              </For>
              <Show when={content()}>
                {(spec) => (
                  <ControlOf
                    spec={spec()}
                    value={props.values[contentProp]}
                    onChange={props.onChange}
                  />
                )}
              </Show>
            </SimpleGrid>
            <For each={groupsOf(props.input.props, props.input.first)}>
              {(group) => (
                <Disclosure label={`${group.label} (${group.props.length})`}>
                  <SimpleGrid type="container" cols={{ base: 1, "22.5rem": 2 }} spacing="sm">
                    <For each={group.props}>{(spec) => control(spec)}</For>
                  </SimpleGrid>
                </Disclosure>
              )}
            </For>
          </Stack>
        </Box>
      </Flex>
      <Box bd="0 solid var(--solix-color-border)" style={{ "border-top-width": "1px" }}>
        <CodeView tokens={tokens()} changed={changed()} onReset={props.onReset} />
      </Box>
    </Box>
  );
}

export type StandaloneConfiguratorProps = {
  readonly input: ConfiguratorInput;
  readonly schemeSwitch?: boolean;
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
      onChange={(name, value) =>
        setValues((draft) => {
          if (value === undefined) delete draft[name];
          else draft[name] = value;
        })
      }
      onReset={() =>
        setValues((draft) => {
          for (const name of Object.keys(draft)) delete draft[name];
          Object.assign(draft, props.input.initial);
        })
      }
    />
  );
}
