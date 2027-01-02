import { join } from "node:path";
import { afterAll, expect, test } from "vite-plus/test";
import {
  componentPropsOf,
  type Control,
  libraryComponentProps,
  libraryEntries,
} from "#/scripts/component-props.ts";
import { merged, tablesIn } from "#/packages/core/spec/collected.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { palettes, shades } from "#/packages/core/src/color-table.ts";
import { openSpecProgram } from "#/scripts/component-spec.ts";
import { openProgram, stringLiteralTypesOf, ts, virtualFile } from "#/scripts/syntax.ts";

let wholeLibrary: ReturnType<typeof openSpecProgram> | undefined;

function openLibraryOnce() {
  wholeLibrary ??= openSpecProgram();
  return wholeLibrary;
}

afterAll(() => wholeLibrary?.program.dispose());

const probe = `import type { JSX } from "@solidjs/web";

type Responsive<V> = V | { base?: V; md?: V };

type ProbeProps<Several extends boolean> = {
  closed?: "start" | "end";
  suggested?: "start" | "end" | (string & {});
  scale?: "sm" | "md" | number | (string & {});
  numeric?: 1 | 2 | 3;
  flag?: boolean;
  onlyTrue?: true;
  openString?: string | 0 | Responsive<string>;
  template?: "red" | \`#\${string}\`;
  span?: Responsive<number | "auto" | "content">;
  responsiveClosed?: Responsive<"row" | "column">;
  shape?: { width: number };
  propsBag?: { size?: string; onClick?: () => void };
  callbacks?: { get: () => void; set: () => void };
  holder?: { size: string; methods: { get: () => void } };
  partialHolder?: { size: string; methods?: { get: () => void } };
  tag?: "div" | "span" | ((props: object) => JSX.Element) | (string & {});
  handler?: () => void;
  picked?: Several extends true ? File[] : File | null;
};

function Probe<Several extends boolean>(props: ProbeProps<Several>): JSX.Element {
  return <div>{String(props.closed)}</div>;
}

export { Probe };
`;

const select = (...options: (string | number | boolean)[]): Control => ({
  type: "select",
  options,
});

test("a prop's control is a select only for a closed union of literals or literals beside the string & {} idiom, a boolean only for both booleans, otherwise the control of the union's open part, and an object control only where no scalar control can give a value, so no control offers a value the type refuses or hides its open values", () => {
  const [props] = Object.values(componentPropsOf([virtualFile(probe, ".tsx")]));
  const controls = Object.fromEntries(props.map(({ name, control }) => [name, control]));

  expect(controls).toEqual({
    closed: select("end", "start"),
    suggested: select("end", "start"),
    scale: { type: "text" },
    numeric: select(1, 2, 3),
    flag: { type: "boolean" },
    onlyTrue: select(true),
    openString: { type: "text" },
    template: { type: "text" },
    span: { type: "number" },
    responsiveClosed: select("column", "row"),
    shape: { type: "object" },
    propsBag: { type: false },
    callbacks: { type: false },
    holder: { type: false },
    partialHolder: { type: "object" },
    tag: select("div", "span"),
    handler: { type: false },
    picked: { type: false },
  });

  const callable = Object.fromEntries(props.map(({ name, callable }) => [name, callable]));
  expect(callable.propsBag).toBe(false);
  expect(callable.callbacks).toBe(true);
  expect(callable.handler).toBe(true);
});

const genericProbe = `import type { JSX } from "@solidjs/web";

type Held<Many extends boolean, Value extends string> = Many extends true ? readonly Value[] : Value | null;

function Probe<Many extends boolean = false, Value extends string = string>(props: {
  value?: Held<Many, Value>;
  shape?: Many extends true ? { width: number } : { height: number };
}): JSX.Element {
  return <div>{String(props.value)}</div>;
}

export { Probe };
`;

test("a prop whose type depends on a type parameter has the control of what it can be, so a value that is a text or a list is a text", () => {
  const [props] = Object.values(componentPropsOf([virtualFile(genericProbe, ".tsx")]));
  expect(Object.fromEntries(props.map(({ name, control }) => [name, control]))).toEqual({
    value: { type: "text" },
    shape: { type: "object" },
  });
});

const sharedPropTypes = join(repositoryRoot, "packages/core/src/part-props.ts");
const sharedDefaults = join(repositoryRoot, "packages/core/src/defaults.ts");
const librarySource = join(repositoryRoot, "packages/core/src");

const factsProbe = `import type { JSX } from "@solidjs/web";
import type { ElementProps, PolymorphicProps } from ${JSON.stringify(sharedPropTypes)};
import type { ComponentProps } from "@solidjs/web";
import type { OsechiColor } from ${JSON.stringify(join(librarySource, "colors.ts"))};
import type { ScaleValue, StyleProp, VariableProp } from ${JSON.stringify(join(librarySource, "style-props.ts"))};
import { defineVariables } from ${JSON.stringify(join(librarySource, "variables.ts"))};

const probeVariables = defineVariables("Probe", {
  "probe-height": { kind: "length", scale: "control-height", responsive: false },
  "probe-radius": { kind: "length", scale: "radius", responsive: false },
});

type Size = "xs" | "sm" | "md" | "lg" | "xl";

type ProbeProps = ElementProps<
  "div",
  { root: object },
  {
    tint?: OsechiColor;
    height?: VariableProp<typeof probeVariables, "probe-height", ScaleValue<"spacing">>;
    radius?: VariableProp<typeof probeVariables, "probe-radius">;
    gap?: StyleProp<ScaleValue<"spacing">>;
    look?: Size | (string & {});
    count?: number;
    either?: "auto" | number | (string & {});
    closed?: "start" | "end";
    bag?: Omit<ComponentProps<"div">, "children"> & { children?: never };
    shape?: { width: number };
    words?: { am: string; pm?: string | null; rule?: RegExp; sides?: readonly ("top" | number)[] };
    rules?: Readonly<Record<string, RegExp>>;
    kinds?: readonly string[] | Readonly<Record<string, boolean>>;
  }
>;

function Probe(props: ProbeProps): JSX.Element {
  return <div>{String(props.closed)}</div>;
}

function Shaped(props: PolymorphicProps<"div", { root: object }, { tone?: "calm" }>): JSX.Element {
  return <div>{String(props.tone)}</div>;
}

export { Probe, Shaped };
`;

test(
  "a prop keeps every literal of its type, open union or not, says what else it takes, names the token scale its type takes the keys of, by the variable row or the ScaleValue that types it and not by its literals alone, with the keys in the order the tokens declare them, gives the palettes and shades of a prop typed as the library's colour, and is shared when every element or polymorphic component takes it",
  { tags: ["rule:configurator-served-specof"] },
  () => {
    const { Probe, Shaped } = componentPropsOf([virtualFile(factsProbe, ".tsx")]);
    const facts = Object.fromEntries(
      Probe.filter(({ shared }) => !shared).map(({ name, literals, open, scale, color }) => [
        name,
        {
          literals: name === "tint" ? literals.length : literals,
          open,
          ...(scale === undefined ? {} : { scale }),
          ...(color === undefined ? {} : { color }),
        },
      ]),
    );
    const size = ["xs", "sm", "md", "lg", "xl"];

    expect(facts).toEqual({
      tint: {
        literals: expect.any(Number),
        open: "text",
        color: {
          palettes: [...palettes],
          shades: [...shades],
        },
      },
      height: { literals: size, open: "text-or-number", scale: "spacing" },
      radius: {
        literals: ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"],
        open: "text-or-number",
        scale: "radius",
      },
      gap: { literals: size, open: "text-or-number", scale: "spacing" },
      look: { literals: expect.arrayContaining(size), open: "text" },
      count: { literals: [], open: "number" },
      either: { literals: ["auto"], open: "text-or-number" },
      closed: { literals: expect.arrayContaining(["start", "end"]), open: false },
      bag: { literals: [], open: false },
      shape: { literals: [], open: false },
      words: { literals: [], open: false },
      rules: { literals: [], open: false },
      kinds: { literals: [], open: false },
    });
    expect(Probe.filter(({ shared }) => shared).map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        "classes",
        "styles",
        "unstyled",
        "class",
        "style",
        "m",
        "hiddenFrom",
      ]),
    );
    expect(Shaped.filter(({ shared }) => !shared).map(({ name }) => name)).toEqual(["tone"]);
    expect(Shaped.find(({ name }) => name === "component")?.shared).toBe(true);
    const gridProps = openLibraryOnce().components.find(({ name }) => name === "Grid")?.props ?? [];
    for (const name of ["classes", "styles", "unstyled"]) {
      expect(gridProps.find((prop) => prop.name === name)).toMatchObject({
        shared: true,
        declaredBy: "StylesApiProps",
      });
    }
  },
);

test(
  "an object prop that takes an element's props says what each of them takes, a data attribute by its pattern among them, and leaves out children and what only a function can give; another object prop says nothing",
  { tags: ["rule:configurator-served-specof"] },
  () => {
    const { Probe } = componentPropsOf([virtualFile(factsProbe, ".tsx")]);
    const entriesOf = (prop: string) => Probe.find(({ name }) => name === prop)?.entries;

    expect(entriesOf("bag")).toMatchObject({
      title: { literals: [false], open: "text", object: false },
      tabindex: { literals: [false], open: "text-or-number", object: false },
      class: { literals: expect.arrayContaining([null]), open: "text-or-number", object: true },
      style: { literals: [false], open: "text", object: true },
      "data-*": {
        literals: expect.arrayContaining([true, false]),
        open: "text-or-number",
        object: false,
      },
    });
    for (const name of ["root", "children", "ref", "onClick"]) {
      expect(entriesOf("bag")).not.toHaveProperty(name);
    }
    expect(entriesOf("shape")).toBeUndefined();
  },
);

test(
  "an object prop of the library's own says what its type takes, at every depth, and leaves out what JSON cannot write",
  { tags: ["rule:configurator-served-specof"] },
  () => {
    const { Probe } = componentPropsOf([virtualFile(factsProbe, ".tsx")]);
    const shapeOf = (prop: string) => Probe.find(({ name }) => name === prop)?.shape;

    expect(shapeOf("words")).toEqual({
      kind: "object",
      required: ["am"],
      members: {
        am: { kind: "text" },
        pm: {
          kind: "either",
          shapes: [{ kind: "one-of", literals: [null] }, { kind: "text" }],
        },
        sides: {
          kind: "list",
          of: {
            kind: "either",
            shapes: [{ kind: "one-of", literals: ["top"] }, { kind: "number" }],
          },
        },
      },
    });
    expect(shapeOf("rules")).toEqual({ kind: "object", required: [], members: {} });
    expect(shapeOf("kinds")).toEqual({
      kind: "either",
      shapes: expect.arrayContaining([
        { kind: "list", of: { kind: "text" } },
        {
          kind: "object",
          required: [],
          members: {},
          rest: { kind: "one-of", literals: [false, true] },
        },
      ]),
    });
  },
);

const statefulProbe = `import type { JSX } from "@solidjs/web";
import type { ControlledProps, ElementProps } from ${JSON.stringify(sharedPropTypes)};
import { defaultsOf, withDefaults } from ${JSON.stringify(sharedDefaults)};

type StatefulProps = ElementProps<
  "div",
  { root: object },
  ControlledProps<string> & {
    /**
     * The tone it speaks in.
     * It never shouts.
     * @see nowhere
     */
    tone?: "calm" | "loud";
    loop?: boolean;
    renderTone?: (tone: string) => JSX.Element;
    label?: string;
  }
>;

const defaults = defaultsOf<StatefulProps>()({ tone: "calm", loop: true });

function Stateful(rawProps: StatefulProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return <div data-tone={props.tone} data-loop={String(props.loop)} />;
}

export { Stateful };
`;

test(
  "a prop carries its doc comment as its description, and none where it has no doc comment, the literal its component's defaults object declares as its default, every value of a closed union, whether the props every element component shares declare it, and whether it is behaviour: a callback, a prop ControlledProps declares, or an own boolean or closed union of a component that has one of those",
  { tags: ["rule:public-prop-component-library"] },
  () => {
    const { program, components } = openSpecProgram([virtualFile(statefulProbe, ".tsx")]);
    program.dispose();
    const [{ props }] = components;
    const own = props.filter(({ common }) => !common);
    const facts = Object.fromEntries(
      own.map(({ name, description, defaultValue, values, behaviour }) => [
        name,
        { description, defaultValue, values, behaviour },
      ]),
    );

    expect(props.filter(({ common }) => common).map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        "classes",
        "styles",
        "unstyled",
        "class",
        "style",
        "m",
        "hiddenFrom",
      ]),
    );
    expect(facts).toEqual({
      value: { description: expect.any(String), behaviour: true },
      defaultValue: { description: expect.any(String), behaviour: true },
      onChange: { description: expect.any(String), behaviour: true },
      tone: {
        description: "The tone it speaks in. It never shouts.",
        defaultValue: '"calm"',
        values: ["calm", "loud"],
        behaviour: true,
      },
      loop: { description: "", defaultValue: "true", values: [false, true], behaviour: true },
      renderTone: { description: "", behaviour: true },
      label: { description: "", behaviour: false },
    });
  },
);

const docComment = /^\s*\/\*\*/;

test("each public prop of every component the library exports has at most one documented declaration, so its description is one comment and not several run together", () => {
  const { components } = openLibraryOnce();
  const twice = components.flatMap(({ name, props }) =>
    props.flatMap(({ name: prop, declarations }) => {
      const documented = new Set(
        declarations.filter((declaration) => docComment.test(declaration.getFullText())),
      ).size;
      return documented > 1
        ? [
            `${name}: the prop ${prop} is documented on ${documented} declarations, so its description runs their comments together. Document it on one declaration, the type that gives it.`,
          ]
        : [];
    }),
  );

  expect(components.length).toBeGreaterThan(0);
  expect(twice).toEqual([]);
});

const sharedDefaultsProbe = `import type { JSX } from "@solidjs/web";
import { defaultsOf, withDefaults } from ${JSON.stringify(sharedDefaults)};

type Shared = {
  /** The tone. */
  tone?: "calm" | "loud";
};

type PlainProps = Shared;

const calm = defaultsOf<Shared>()({ tone: "calm" });
const loud = defaultsOf<Shared>()({ tone: "loud" });

function toneOf(given: Shared): string {
  const props = withDefaults(loud, given);
  return props.tone;
}

function Calm(rawProps: PlainProps): JSX.Element {
  const props = withDefaults(calm, rawProps);
  return <div data-tone={props.tone} />;
}

function Loud(props: PlainProps): JSX.Element {
  return <div data-tone={toneOf(props)} />;
}

function Plain(props: PlainProps): JSX.Element {
  return <div data-tone={props.tone} />;
}

export { Calm, Loud, Plain };
`;

test("a declared default belongs to the component that gives its defaults object to withDefaults with its own props, itself or through a function it passes its props to, so components that share a prop's declaration keep their own defaults and one that reads none has none", () => {
  const defaults = Object.fromEntries(
    Object.entries(componentPropsOf([virtualFile(sharedDefaultsProbe, ".tsx")])).map(
      ([component, props]) => [component, props.find(({ name }) => name === "tone")?.defaultValue],
    ),
  );

  expect(defaults).toEqual({ Calm: '"calm"', Loud: '"loud"', Plain: undefined });
});

test(
  "the defaults the controls show are exactly these, each read from the Defaults type a component's withDefaults call takes, the colour variant of Button, ColorSchemeScript, whose script text reads the props through its own options type, and Group, which is on unless set to false, among them",
  { tags: ["rule:component-defaults-props-defaultsof"] },
  () => {
    const shown = Object.fromEntries(
      Object.entries(libraryComponentProps()).flatMap(([component, props]) => {
        const defaults = props.flatMap(({ name, defaultValue }) =>
          defaultValue === undefined ? [] : [[name, defaultValue]],
        );
        return defaults.length === 0 ? [] : [[component, Object.fromEntries(defaults)]];
      }),
    );

    const pinned = merged(
      tablesIn<Readonly<Record<string, Readonly<Record<string, string>>>>>(
        "tests/rules/shown-defaults",
        "Defaults",
        import.meta.glob("./shown-defaults/*.ts", { eager: true }),
      ),
    );

    expect([
      ...Object.keys(shown)
        .filter((component) => !Object.hasOwn(pinned, component))
        .map(
          (component) =>
            `${component}: pin the defaults its controls show, ${JSON.stringify(shown[component])}, in tests/rules/shown-defaults/${component}.ts, or in the module of the section whose spec covers it.`,
        ),
      ...Object.keys(pinned)
        .filter((component) => !Object.hasOwn(shown, component))
        .map(
          (component) =>
            `${component}: its controls show no default; drop its pin from tests/rules/shown-defaults.`,
        ),
    ]).toEqual([]);
    expect(shown).toEqual(pinned);
  },
);

const everyValue = join(repositoryRoot, "apps/storybook/every-value.tsx");

test(
  "everyValueOf takes exactly the public props whose spec holds every value: for every exported component, ClosedPropsOf names, among its public props, those that carry values, booleans among them",
  { tags: ["rule:stories-component-specification"] },
  () => {
    const { components } = openLibraryOnce();
    const closedOf = (name: string) => `Closed${name}`;
    const libraries = libraryEntries.map((_, at) => `typeof library${at}`).join(" & ");
    const probe = virtualFile(
      [
        `import type { ClosedPropsOf } from ${JSON.stringify(everyValue)};`,
        ...libraryEntries.map(
          (entry, at) => `import type * as library${at} from ${JSON.stringify(entry)};`,
        ),
        ...components.map(
          ({ name }) => `export type ${closedOf(name)} = ClosedPropsOf<(${libraries})["${name}"]>;`,
        ),
        "",
      ].join("\n"),
      ".ts",
    );
    const program = openProgram([probe]);
    try {
      const aliases = new Map(
        (program.sourceFile(probe)?.statements ?? []).flatMap((statement) =>
          ts.isTypeAliasDeclaration(statement) ? [[statement.name.text, statement.name]] : [],
        ),
      );
      const disagreements = components.flatMap(({ name, props }) => {
        const alias = aliasesOrThrow(aliases, closedOf(name));
        const publicProps = new Set(props.map((prop) => prop.name));
        const typed = stringLiteralTypesOf(program.checker, alias)
          .filter((prop) => publicProps.has(prop))
          .toSorted();
        const spec = props
          .filter(({ values }) => values !== undefined)
          .map((prop) => prop.name)
          .toSorted();
        return typed.join() === spec.join()
          ? []
          : [
              `${name}: ClosedPropsOf names ${typed.join(", ") || "nothing"}, but the spec holds every value of ${spec.join(", ") || "nothing"}. Make the type in apps/storybook/every-value.tsx and the values in scripts/syntax/props.ts tell closed unions alike.`,
            ];
      });

      expect(components.length).toBeGreaterThan(0);
      expect(disagreements).toEqual([]);
    } finally {
      program.dispose();
    }
  },
);

function aliasesOrThrow(aliases: ReadonlyMap<string, ts.Node>, name: string): ts.Node {
  const alias = aliases.get(name);
  if (!alias) throw new Error(`${name}: the probe declares no such alias.`);
  return alias;
}

const inheritingProbe = `import type { JSX } from "@solidjs/web";
import type { ControlledProps, ElementProps, OpenedProps, PolymorphicProps } from ${JSON.stringify(sharedPropTypes)};

type ToneProps = { tone?: "calm" | "loud" };

function Part(props: ElementProps<"div", { root: object }, { size?: "sm" | "lg" }>): JSX.Element {
  return <div data-size={props.size} />;
}

function Owner(props: ElementProps<"div", { root: object }, ControlledProps<string> & ToneProps>): JSX.Element {
  return <div data-tone={props.tone} />;
}

Owner.Part = Part;

function Sharer(props: ElementProps<"div", { root: object }, ToneProps & { width?: "narrow" | "wide" }>): JSX.Element {
  return <div data-tone={props.tone} data-width={props.width} />;
}

function Dialog(props: ElementProps<"div", { root: object }, OpenedProps & { size?: "sm" | "lg" }>): JSX.Element {
  return <div data-open={String(props.opened)} data-size={props.size} />;
}

function Rooted(props: PolymorphicProps<"div", { root: object }, { size?: "sm" | "lg" }>): JSX.Element {
  return <div data-size={props.size} />;
}

export { Dialog, Owner, Part, Rooted, Sharer };
`;

test("a component is stateful when a prop drives its state, a callback other than the renderRoot every polymorphic component takes or one that ControlledProps or OpenedProps declares, or when it is a static part of a stateful component; its own closed props are behaviour, and so is any prop whose declaration is behaviour on another component", () => {
  const { program, components } = openSpecProgram([virtualFile(inheritingProbe, ".tsx")]);
  program.dispose();
  const behaviour = Object.fromEntries(
    components.map(({ name, props }) => [
      name,
      props.filter((prop) => !prop.common && prop.behaviour).map((prop) => prop.name),
    ]),
  );

  expect(behaviour).toEqual({
    Dialog: ["opened", "onClose", "size"],
    Owner: ["value", "defaultValue", "onChange", "tone"],
    Part: ["size"],
    Rooted: [],
    Sharer: ["tone"],
  });
});

const noOpProbe = `import type { JSX } from "@solidjs/web";

type Manager = {
  get: (defaultValue: "light" | "dark") => "light" | "dark";
  set: (value: "light" | "dark") => void;
  subscribe: (onUpdate: (value: "light" | "dark") => void) => void;
};

type NoOpProps = {
  manager?: Manager;
  open?: () => "yes" | "no";
  list?: () => File[];
  record?: () => Record<string, boolean>;
  read?: (from: string) => Promise<File[]>;
  save?: () => Promise<void>;
  scale?: (from: number) => number;
  text?: () => string;
  later?: () => Promise<string>;
  settings?: () => { size?: number } & { tone?: string };
  both?: { stop: () => void } & { start: () => void };
  made?: () => Date;
};

function NoOp(props: NoOpProps): JSX.Element {
  return <div>{String(props.manager)}</div>;
}

export { NoOp };
`;

test("a hash import and Storybook's relative import of component-props are one module, and forget clears the cache both see", async () => {
  const hashed = await import("#/scripts/component-props.ts");
  const { componentPropsModule: relative } =
    await import("#/apps/storybook/tests/support/component-props-module.ts");
  expect(hashed.libraryComponentProps).toBe(relative.libraryComponentProps);
  const entries = [virtualFile(probe, ".tsx")];
  const before = hashed.libraryComponentProps(entries);
  expect(relative.libraryComponentProps(entries)).toBe(before);
  relative.forgetComponentProps(entries);
  const after = hashed.libraryComponentProps(entries);
  expect(after).not.toBe(before);
  expect(relative.libraryComponentProps(entries)).toBe(after);
});

test("a prop whose callbacks return nothing or a union of literals has a no-op to substitute, as has one that returns a number, a text, a list, a record of any keys, an object whose keys are all optional or a promise of these, or an intersection of objects of callbacks, and one that returns another type has none", () => {
  const [props] = Object.values(componentPropsOf([virtualFile(noOpProbe, ".tsx")]));
  const substitutes = Object.fromEntries(props.map(({ name, substitute }) => [name, substitute]));

  expect(substitutes).toEqual({
    manager: {
      kind: "no-op",
      noOp: {
        members: {
          get: { returns: { gives: expect.toBeOneOf(["light", "dark"]) } },
          set: { returns: "nothing" },
          subscribe: { returns: "nothing" },
        },
      },
    },
    open: { kind: "no-op", noOp: { returns: { gives: expect.toBeOneOf(["yes", "no"]) } } },
    list: { kind: "no-op", noOp: { returns: { gives: [] } } },
    record: { kind: "no-op", noOp: { returns: { gives: {} } } },
    read: { kind: "no-op", noOp: { returns: { resolves: { gives: [] } } } },
    save: { kind: "no-op", noOp: { returns: { resolves: "nothing" } } },
    scale: { kind: "no-op", noOp: { returns: { gives: 0 } } },
    text: { kind: "no-op", noOp: { returns: { gives: "" } } },
    later: { kind: "no-op", noOp: { returns: { resolves: { gives: "" } } } },
    settings: { kind: "no-op", noOp: { returns: { gives: {} } } },
    both: {
      kind: "no-op",
      noOp: { members: { stop: { returns: "nothing" }, start: { returns: "nothing" } } },
    },
    made: undefined,
  });
});

const patternProbe = `import type { JSX } from "@solidjs/web";

type PatternProps = { characters?: "letters" | "digits" | RegExp };

function Pattern(props: PatternProps): JSX.Element {
  return <div>{String(props.characters)}</div>;
}

export { Pattern };
`;

test("a RegExp beside literals is an object and no function, so a story that gives one of the literals records it and plays another", () => {
  const [[characters]] = Object.values(componentPropsOf([virtualFile(patternProbe, ".tsx")]));

  expect([...characters.kinds].sort()).toEqual(["absent", "literal", "object"]);
  expect(characters.substitute).toEqual({ kind: "another", values: ["digits", "letters"] });
});
