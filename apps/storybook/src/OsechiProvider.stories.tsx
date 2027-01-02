import {
  Box,
  Button,
  colorSchemeAttribute,
  createColorScheme,
  createTheme,
  defaultTheme,
  Group,
  localStorageColorSchemeManager,
  mergeThemes,
  OptionalPortal,
  type OsechiColorScheme,
  type OsechiColorSchemeManager,
  type OsechiComputedColorScheme,
  OsechiProvider,
  type OsechiProviderProps,
  type OsechiTheme,
  Paper,
  px,
  rem,
  SimpleGrid,
  Text,
  TextInput,
  useTheme,
  virtualColor,
} from "@osechi/core";
import { createEffect, createSignal, For, Show } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const themedPadding = "3rem";
const schemeRoot = "Scheme root";
const storageKeys = {
  unused: "story-default-color-scheme",
  changingDefault: "story-changing-default",
  shared: "story-shared-color-scheme",
  outer: "story-outer-color-scheme",
  mounted: "story-mounted-color-scheme",
  inline: "story-inline-color-scheme",
  forced: "story-forced-color-scheme",
};
const pageStorageKey = "osechi-color-scheme-value";
const storeOfThePage = localStorageColorSchemeManager();

function OnItsOwnElement(props: OsechiProviderProps & { label?: string }) {
  const [root, setRoot] = createSignal<HTMLElement>();
  return (
    <OsechiProvider getRootElement={root} {...props}>
      <section aria-label={props.label ?? schemeRoot} ref={setRoot}>
        {props.children}
      </section>
    </OsechiProvider>
  );
}

function SchemeButtons(props: { of: string }) {
  const { colorScheme, setColorScheme, toggleColorScheme, clearColorScheme } = createColorScheme();
  return (
    <>
      <Button onClick={() => setColorScheme("dark")}>Dark in {props.of}</Button>
      <Button onClick={toggleColorScheme}>Toggle in {props.of}</Button>
      <Button onClick={clearColorScheme}>Clear in {props.of}</Button>
      <output aria-label={`Chosen in ${props.of}`}>{colorScheme()}</output>
    </>
  );
}

function schemeOn(element: HTMLElement): string | null {
  return element.getAttribute(colorSchemeAttribute);
}

const meta = {
  component: OsechiProvider,
  argTypes: argTypesOf(OsechiProvider),
  args: { theme: createTheme({ spacing: { md: themedPadding } }) },
  beforeEach: () => {
    for (const key of Object.values(storageKeys)) localStorage.removeItem(key);
    storeOfThePage.clear();
  },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <Box p="md" data-testid="themed">
        Padded by the theme's md spacing
      </Box>
    </OnItsOwnElement>
  ),
} satisfies ComponentMeta<typeof OsechiProvider>;

export default meta;

type Story = ComponentStory<typeof meta>;

const configuratorArgs = { cssVariablesSelector: "[data-osechi-provider-demo]" };

export const Configurator: Story = {
  ...configuratorOf({ ...meta, args: { ...meta.args, ...configuratorArgs } }),
  args: configuratorArgs,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("0 changed")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Reset" })).toBeDisabled();
  },
};

export const ThemedSpacing: Story = {
  args: { withCssVariables: true },
  play: async ({ canvas }) => {
    const probe = document.createElement("div");
    probe.style.paddingTop = themedPadding;
    document.body.append(probe);
    const expected = getComputedStyle(probe).paddingTop;
    probe.remove();
    await expect(canvas.getByTestId("themed")).toHaveStyle({ paddingTop: expected });
  },
};

declare module "@osechi/core" {
  interface OsechiPalettes {
    dusk: true;
    accent: true;
    action: true;
  }
}

const dusk = [
  "#f3f0ff",
  "#e5dbff",
  "#d0bfff",
  "#b197fc",
  "#9775fa",
  "#845ef7",
  "#b8a6f2",
  "#6741d9",
  "#5f3dc4",
  "#3b2a80",
] as const;
const themedText = { white: "rgb(255, 250, 240)", black: "rgb(26, 26, 46)" };

export const ThemeColours: Story = {
  args: {
    theme: createTheme({ colors: { dusk }, white: themedText.white, black: themedText.black }),
  },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <Button color="dusk">Dusk</Button>
      <Button color="dusk.9">Dusk 9</Button>
      <Button color="dusk.9" autoContrast={false}>
        Dusk 9 without autoContrast
      </Button>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    await expect(button("Dusk")).toHaveStyle({
      backgroundColor: "rgb(184, 166, 242)",
      color: themedText.black,
    });
    await expect(button("Dusk 9")).toHaveStyle({ backgroundColor: "rgb(59, 42, 128)" });
    await expect(button("Dusk 9 without autoContrast")).toHaveStyle({ color: themedText.white });
  },
};

export const VirtualColourOverAnother: Story = {
  args: {
    theme: createTheme({
      colors: {
        accent: virtualColor({ name: "accent", light: "teal", dark: "grape" }),
        action: virtualColor({ name: "action", light: "accent", dark: "accent" }),
      },
    }),
  },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <For each={["light", "dark"] as const}>
        {(scheme) => (
          <Box role="group" aria-label={scheme} data-osechi-color-scheme={scheme} p="md">
            <Button color="action">Action</Button>
            <Button color={scheme === "light" ? "teal" : "grape"}>The palette behind it</Button>
          </Box>
        )}
      </For>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    for (const scheme of ["light", "dark"]) {
      const inScheme = within(canvas.getByRole("group", { name: scheme }));
      const behind = inScheme.getByRole("button", { name: "The palette behind it" });
      const { backgroundColor, color } = getComputedStyle(behind);
      await expect(inScheme.getByRole("button", { name: "Action" })).toHaveStyle({
        backgroundColor,
        color,
      });
    }
  },
};

const ownSurfaces = { page: "rgb(255, 243, 220)", panel: "rgb(255, 250, 240)" };

export const ThemeSurfaces: Story = {
  args: {
    theme: createTheme({
      surfaces: {
        light: { ...ownSurfaces, input: "#e6f5ea" },
        dark: { page: "#1b1410", panel: "#2b211a", input: "#17301f" },
      },
    }),
  },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <Box data-osechi-color-scheme="light" bg="surface-page" p="md" data-testid="page">
        <Paper p="md">
          <TextInput label="Dish" />
        </Paper>
      </Box>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const page = canvas.getByTestId("page");
    await expect(page).toHaveStyle({ backgroundColor: ownSurfaces.page });
    await expect(page.firstElementChild).toHaveStyle({ backgroundColor: ownSurfaces.panel });
    await expect(canvas.getByRole("textbox")).toHaveStyle({
      backgroundColor: "rgb(230, 245, 234)",
    });
  },
};

export const OwnSizeNames: Story = {
  args: {
    theme: createTheme({
      spacing: { huge: "5rem" },
      fontSizes: { huge: "3rem" },
      lineHeights: { huge: "1.2" },
      radius: { huge: "2rem" },
    }),
  },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <Box p="huge" bg="gray.1" bdrs="huge" data-testid="own sizes">
        <Text size="huge">Huge</Text>
      </Box>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    await expect(canvas.getByTestId("own sizes")).toHaveStyle({
      paddingTop: `${5 * rem}px`,
      borderTopLeftRadius: `${2 * rem}px`,
    });
    await expect(canvas.getByText("Huge")).toHaveStyle({ fontSize: `${3 * rem}px` });
  },
};

export const PaletteOfTwelveShades: Story = {
  args: { theme: createTheme({ colors: { dusk: [...dusk, "#2a1d5c", "#1a1040"] } }) },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <Group>
        <Button color="dusk.10">Dusk 10</Button>
        <Box bg="dusk.11" c="white" p="md">
          Dusk 11
        </Box>
      </Group>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Dusk 10" })).toHaveStyle({
      backgroundColor: "rgb(42, 29, 92)",
    });
    await expect(canvas.getByText("Dusk 11")).toHaveStyle({ backgroundColor: "rgb(26, 16, 64)" });
  },
};

const themedFont = "Georgia, serif";
const fontScope = "data-themed-font";
const textIn = { page: "Text outside the theme", theme: "Text under the theme" };
const buttonIn = { page: "Button outside the theme", theme: "Button under the theme" };

function fontFamilyAs(written: string): string {
  const probe = document.createElement("div");
  probe.style.fontFamily = written;
  document.body.append(probe);
  const computed = getComputedStyle(probe).fontFamily;
  probe.remove();
  return computed;
}

export const ThemedFontFamily: Story = {
  render: () => (
    <>
      <p>{textIn.page}</p>
      <Button>{buttonIn.page}</Button>
      <OnItsOwnElement
        label="Themed font"
        theme={createTheme({ fontFamily: themedFont })}
        cssVariablesSelector={`[${fontScope}]`}
      >
        <div {...{ [fontScope]: "" }}>
          <p>{textIn.theme}</p>
          <Button>{buttonIn.theme}</Button>
        </div>
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    const token = getComputedStyle(document.documentElement).getPropertyValue(
      "--osechi-font-family",
    );
    const fontOf = (text: string) => getComputedStyle(canvas.getByText(text)).fontFamily;
    const pageFont = getComputedStyle(document.body).fontFamily;

    await expect(pageFont).not.toBe(fontFamilyAs(themedFont));
    await expect(fontOf(textIn.page)).toBe(pageFont);
    await expect(fontOf(textIn.theme)).toBe(pageFont);
    await expect(fontOf(buttonIn.page)).toBe(fontFamilyAs(token));
    await expect(fontOf(buttonIn.theme)).toBe(fontFamilyAs(themedFont));
  },
};

const ownFont = "Courier New, monospace";
const ownFontClass = "story-own-font";
const ownFontBy = { ff: "Font from ff", classes: "Font from classes", styles: "Font from styles" };

export const OwnFontBeatsTheThemedFont: Story = {
  render: () => (
    <>
      <style>{`.${ownFontClass}{font-family:${ownFont}}`}</style>
      <OnItsOwnElement
        label="Own font"
        theme={createTheme({ fontFamily: themedFont })}
        cssVariablesSelector={`[${fontScope}]`}
      >
        <div {...{ [fontScope]: "" }}>
          <Button ff={ownFont}>{ownFontBy.ff}</Button>
          <Button classes={{ root: ownFontClass }}>{ownFontBy.classes}</Button>
          <Button styles={{ root: { "font-family": ownFont } }}>{ownFontBy.styles}</Button>
        </div>
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    for (const text of Object.values(ownFontBy)) {
      await expect({ text, font: getComputedStyle(canvas.getByText(text)).fontFamily }).toEqual({
        text,
        font: fontFamilyAs(ownFont),
      });
    }
  },
};

const notPalettes = ["bleu", "red.6"];

function themeWithPrimary(primaryColor: string): OsechiTheme {
  const theme = createTheme({});
  Reflect.set(theme, "primaryColor", primaryColor);
  return theme;
}

export const PrimaryColorFallsBack: Story = {
  render: () => (
    <>
      {notPalettes.map((primaryColor) => (
        <OnItsOwnElement
          label={`Primary ${primaryColor}`}
          theme={themeWithPrimary(primaryColor)}
          cssVariablesSelector=".unused"
        >
          <p>{`Primary ${primaryColor}`}</p>
        </OnItsOwnElement>
      ))}
    </>
  ),
  beforeEach: () => {
    const warnings = spyOn(globalThis.console, "warn").mockImplementation(() => undefined);
    return () => warnings.mockRestore();
  },
  play: async () => {
    for (const primaryColor of notPalettes) {
      await expect(globalThis.console.warn).toHaveBeenCalledWith(
        expect.stringContaining(`"${primaryColor}"`),
      );
    }
  },
};

const notShades = [12, "6", { light: 4 }];

function themeWithShade(primaryShade: unknown): OsechiTheme {
  const theme = createTheme({});
  Reflect.set(theme, "primaryShade", primaryShade);
  return theme;
}

export const PrimaryShadeFallsBack: Story = {
  render: () => (
    <>
      <For each={notShades}>
        {(primaryShade) => (
          <OnItsOwnElement
            label={`Shade ${JSON.stringify(primaryShade)}`}
            theme={themeWithShade(primaryShade)}
            cssVariablesSelector=".unused"
          >
            <p>{`Shade ${JSON.stringify(primaryShade)}`}</p>
          </OnItsOwnElement>
        )}
      </For>
    </>
  ),
  beforeEach: PrimaryColorFallsBack.beforeEach,
  play: async () => {
    for (const primaryShade of notShades) {
      await expect(globalThis.console.warn).toHaveBeenCalledWith(
        expect.stringContaining(`theme.primaryShade=${JSON.stringify(primaryShade)}`),
      );
    }
  },
};

const textScope = "data-story-theme-text";

const onItsOwnText = (theme: OsechiTheme) =>
  ({
    args: { theme, cssVariablesSelector: `[${textScope}]` },
    render: (args) => (
      <>
        <Group>
          <Button>Button of the page</Button>
          <Text>Text of the page</Text>
        </Group>
        <OnItsOwnElement {...args}>
          <Group {...{ [textScope]: "" }}>
            <Button>Themed button</Button>
            <Text>Themed text</Text>
          </Group>
        </OnItsOwnElement>
      </>
    ),
  }) satisfies Story;

export const FontWeights: Story = {
  ...onItsOwnText(createTheme({ fontWeights: { regular: "300", medium: "800" } })),
  play: async ({ canvas }) => {
    const weightOf = (text: string) => getComputedStyle(canvas.getByText(text)).fontWeight;
    await expect(weightOf("Button of the page")).toBe("500");
    await expect(weightOf("Text of the page")).toBe("400");
    await expect(weightOf("Themed button")).toBe("800");
    await expect(weightOf("Themed text")).toBe("300");
  },
};

export const Scale: Story = {
  ...onItsOwnText(createTheme({ scale: 1.5 })),
  play: async ({ canvas }) => {
    const sizesOf = (name: string) => {
      const { fontSize, height, paddingLeft } = getComputedStyle(
        canvas.getByRole("button", { name }),
      );
      return [fontSize, height, paddingLeft].map((size) => Number.parseFloat(size));
    };
    await expect(sizesOf("Themed button")).toEqual(
      sizesOf("Button of the page").map((size) => size * 1.5),
    );
  },
};

declare module "@osechi/core" {
  interface OsechiBreakpoints {
    banquet: true;
  }
}

const dishes = ["Black beans", "Rolled omelette", "Herring roe"];

export const Breakpoints: Story = {
  args: { theme: createTheme({ breakpoints: { banquet: "10em", md: "400em" } }) },
  render: (args) => (
    <>
      <SimpleGrid cols={{ base: 1, banquet: 2, xs: 3 }} aria-label="Grid of the page" role="group">
        <For each={dishes}>{(dish) => <Box p="md">{dish}</Box>}</For>
      </SimpleGrid>
      <OnItsOwnElement {...args}>
        <SimpleGrid
          cols={{ base: 1, banquet: 2, md: 3 }}
          aria-label="Grid under the theme"
          role="group"
        >
          <For each={dishes}>{(dish) => <Box p="md">{dish}</Box>}</For>
        </SimpleGrid>
        <Text visibleFrom="md">Shown from the theme's md</Text>
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    const columnsOf = (name: string) =>
      getComputedStyle(canvas.getByRole("group", { name })).gridTemplateColumns.split(" ").length;
    await expect(columnsOf("Grid of the page")).toBe(
      matchMedia("(min-width: 36em)").matches ? 3 : 1,
    );
    await expect(columnsOf("Grid under the theme")).toBe(2);
    await expect(canvas.getByText("Shown from the theme's md")).not.toBeVisible();
  },
};

function PageFrame(props: { children: string }) {
  const theme = useTheme();
  const space = () => mergeThemes(defaultTheme, theme()).spacing.md;
  return (
    <Box role="group" aria-label="Frame" style={{ padding: space(), "min-height": rem(120) }}>
      <Text>{props.children}</Text>
      <output aria-label="Space in the frame">{px(space())}px</output>
    </Box>
  );
}

export const ReadInAComponent: Story = {
  args: {
    theme: mergeThemes(createTheme({ spacing: { md: "1rem" } }), { spacing: { md: "3rem" } }),
  },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <PageFrame>A frame of the app's own, with the theme's medium space</PageFrame>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const { padding, minHeight } = getComputedStyle(canvas.getByRole("group", { name: "Frame" }));
    await expect(padding).toBe("48px");
    await expect(minHeight).toBe("120px");
    await expect(canvas.getByRole("status", { name: "Space in the frame" })).toHaveTextContent(
      "48px",
    );
  },
};

export const CursorType: Story = {
  ...onItsOwnText(createTheme({ cursorType: "default" })),
  play: async ({ canvas }) => {
    const cursorOf = (name: string) =>
      getComputedStyle(canvas.getByRole("button", { name })).cursor;
    await expect(cursorOf("Button of the page")).toBe("pointer");
    await expect(cursorOf("Themed button")).toBe("default");
  },
};

export const DisabledOpacity: Story = {
  args: {
    theme: createTheme({ disabledOpacity: 0.25 }),
    cssVariablesSelector: `[${textScope}]`,
  },
  render: (args) => (
    <Group>
      <Button disabled>Disabled on the page</Button>
      <OnItsOwnElement {...args}>
        <Group {...{ [textScope]: "" }}>
          <Button disabled>Disabled and themed</Button>
        </Group>
      </OnItsOwnElement>
    </Group>
  ),
  play: async ({ canvas }) => {
    const opacityOf = (name: string) =>
      getComputedStyle(canvas.getByRole("button", { name })).opacity;
    await expect(opacityOf("Disabled on the page")).toBe("0.5");
    await expect(opacityOf("Disabled and themed")).toBe("0.25");
  },
};

export const FontSmoothing: Story = {
  ...onItsOwnText(createTheme({ fontSmoothing: true })),
  play: async ({ canvas }) => {
    const smoothed = (text: string) =>
      getComputedStyle(canvas.getByText(text))
        .getPropertyValue("--osechi-font-smoothing-webkit")
        .trim();
    await expect(smoothed("Text of the page")).toBe("");
    await expect(smoothed("Themed text")).toBe("antialiased");
  },
};

const ringOf = (button: HTMLElement) => getComputedStyle(button).outlineStyle;

export const FocusRingAlways: Story = {
  ...onItsOwnText(createTheme({ focusRing: "always" })),
  play: async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    button("Button of the page").focus({ focusVisible: false });
    await expect(ringOf(button("Button of the page"))).toBe("none");
    button("Themed button").focus({ focusVisible: false });
    await expect(ringOf(button("Themed button"))).toBe("solid");
  },
};

export const FocusRingNever: Story = {
  ...onItsOwnText(createTheme({ focusRing: "never" })),
  play: async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    button("Button of the page").focus({ focusVisible: true });
    await expect(ringOf(button("Button of the page"))).toBe("solid");
    button("Themed button").focus({ focusVisible: true });
    await expect(ringOf(button("Themed button"))).toBe("none");
  },
};

const ownInteraction = { focus: "story-own-focus", press: "story-own-press" };

export const FocusClassName: Story = {
  render: () => (
    <>
      <style>{`.${ownInteraction.focus}:focus-visible{outline:4px dashed currentColor;outline-offset:4px}`}</style>
      <OnItsOwnElement theme={createTheme({ focusClassName: ownInteraction.focus })}>
        <Button variant="default">Focus look of the app</Button>
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Focus look of the app" });
    button.focus({ focusVisible: true });
    await expect(button).toHaveStyle({ outlineStyle: "dashed", outlineWidth: "4px" });
  },
};

export const ActiveClassName: Story = {
  render: () => (
    <>
      <style>{`.${ownInteraction.press}:active{transform:translateY(4px)}`}</style>
      <OnItsOwnElement theme={createTheme({ activeClassName: ownInteraction.press })}>
        <Group>
          <Button variant="default">Press look of the app</Button>
          <Button disabled>Disabled</Button>
        </Group>
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    await expect(button("Press look of the app")).toHaveClass(ownInteraction.press);
    await expect(button("Disabled")).not.toHaveClass(ownInteraction.press);
  },
};

declare module "@osechi/core" {
  interface OsechiThemeOther {
    heroHeight: string;
  }
}

export const OtherValuesOfTheApp: Story = {
  args: { theme: createTheme({ other: { heroHeight: "8rem" } }) },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <Box data-testid="hero" style={(theme) => ({ "min-height": theme.other?.heroHeight })}>
        As tall as the theme's other.heroHeight
      </Box>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    await expect(getComputedStyle(canvas.getByTestId("hero")).minHeight).toBe(`${8 * rem}px`);
  },
};

const namesOfTheParts = (args: OsechiProviderProps) =>
  ({
    args,
    render: (given) => (
      <OnItsOwnElement {...given}>
        <Button variant="default">Named</Button>
      </OnItsOwnElement>
    ),
  }) satisfies Story;

export const ClassNamesPrefix: Story = {
  ...namesOfTheParts({ classNamesPrefix: "app", withStaticClasses: true }),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Named" });
    await expect(button).toHaveClass("app-Button-root");
    await expect(button).not.toHaveClass("osechi-Button-root");
  },
};

export const WithoutStaticClasses: Story = {
  ...namesOfTheParts({ withStaticClasses: false }),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Named" });
    await expect(button.outerHTML).not.toMatch(/osechi-[A-Z]/);
    await expect(getComputedStyle(button).cursor).toBe("pointer");
  },
};

export const WithoutCssVariables: Story = {
  args: { withCssVariables: false },
  play: async ({ canvas }) => {
    const probe = document.createElement("div");
    probe.style.paddingTop = themedPadding;
    document.body.append(probe);
    const themed = getComputedStyle(probe).paddingTop;
    probe.remove();
    await expect(canvas.getByTestId("themed")).not.toHaveStyle({ paddingTop: themed });
  },
};

const outerThemeName = "Under the outer theme";
const ownThemeName = "Under a theme of its own";
const ownThemeScope = "data-own-theme";

const withinAnOuterTheme = (inherit: boolean) =>
  ({
    args: { inherit },
    render: (args) => (
      <OnItsOwnElement
        label="Outer theme"
        theme={createTheme({
          defaultRadius: "20px",
          components: { Button: { defaultProps: { variant: "white" } } },
        })}
        cssVariablesSelector='[aria-label="Outer theme"]'
      >
        <Button>{outerThemeName}</Button>
        <OsechiProvider
          inherit={args.inherit}
          theme={createTheme({ spacing: { md: themedPadding } })}
          cssVariablesSelector={`[${ownThemeScope}]`}
        >
          <div {...{ [ownThemeScope]: "" }}>
            <Button>{ownThemeName}</Button>
          </div>
        </OsechiProvider>
      </OnItsOwnElement>
    ),
  }) satisfies Story;

export const WithInheritAThemeStartsFromTheOuterTheme: Story = {
  ...withinAnOuterTheme(true),
  play: async ({ canvas }) => {
    const own = canvas.getByRole("button", { name: ownThemeName });
    await expect(own).toHaveAttribute("data-variant", "white");
    await expect(own).toHaveStyle({ borderTopLeftRadius: "20px" });
  },
};

export const WithoutInheritAThemeStartsFromTheDefaults: Story = {
  ...withinAnOuterTheme(false),
  play: async ({ canvas }) => {
    const outer = canvas.getByRole("button", { name: outerThemeName });
    const own = canvas.getByRole("button", { name: ownThemeName });
    await expect(outer).toHaveAttribute("data-variant", "white");
    await expect(outer).toHaveStyle({ borderTopLeftRadius: "20px" });
    await expect(own).toHaveAttribute("data-variant", "filled");
    await expect(own).not.toHaveStyle({ borderTopLeftRadius: "20px" });
  },
};

const providerNonce = "provider-nonce";

export const GivesItsNonceToItsStyles: Story = {
  args: { getStyleNonce: () => providerNonce },
  play: async ({ canvasElement }) => {
    const styles = [...canvasElement.ownerDocument.querySelectorAll("style")];
    await expect(styles.find((style) => style.nonce === providerNonce)).toBeInstanceOf(
      HTMLStyleElement,
    );
  },
};

const systemDark = "(prefers-color-scheme: dark)";

function systemPrefers(scheme: OsechiComputedColorScheme): () => void {
  const real = window.matchMedia;
  window.matchMedia = (query: string) =>
    query === systemDark
      ? {
          matches: scheme === "dark",
          media: query,
          onchange: null,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          addListener: () => undefined,
          removeListener: () => undefined,
          dispatchEvent: () => false,
        }
      : real.call(window, query);
  return () => {
    window.matchMedia = real;
  };
}

const everyDefaultColorScheme = everyValueOf(meta, "defaultColorScheme", {
  alike: [
    {
      values: ["auto", "dark"],
      because: {
        kind: "systemScheme",
        scheme: "dark",
        reason: "auto takes the scheme the system prefers",
      },
    },
  ],
});
export const EveryDefaultColorScheme: Story = {
  ...everyDefaultColorScheme,
  play: everyDefaultColorScheme.play,
  beforeEach: () => systemPrefers("dark"),
};

export const EveryForcedColorScheme: Story = {
  ...everyValueOf(meta, "forceColorScheme"),
  play: everyValueOf(meta, "forceColorScheme").play,
};

function settlesOnLight(
  given: Pick<OsechiProviderProps, "defaultColorScheme">,
  shown: string,
): Story {
  return {
    tags: ["play-fn"],
    render: () => (
      <OnItsOwnElement
        colorSchemeManager={localStorageColorSchemeManager({ key: storageKeys.unused })}
        {...given}
      >
        <SchemeButtons of="the provider" />
      </OnItsOwnElement>
    ),
    play: async ({ canvas }) => {
      await regionSettlesOn(canvas, "light");
      await expect(canvas.getByRole("status")).toHaveTextContent(shown);
    },
  };
}

const portalledText = "Portalled text";

export const EnvTestRendersAPortalInPlace: Story = {
  args: { env: "test" },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <OptionalPortal>{portalledText}</OptionalPortal>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region")).toHaveTextContent(portalledText);
  },
};

export const EnvDefaultMovesAPortalToTheBody: Story = {
  args: { env: "default" },
  render: (args) => (
    <OnItsOwnElement {...args}>
      <OptionalPortal>{portalledText}</OptionalPortal>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    await waitFor(() => expect(document.body).toHaveTextContent(portalledText));
    await expect(canvas.getByRole("region")).not.toHaveTextContent(portalledText);
  },
};

export const DefaultsToLight: Story = {
  ...settlesOnLight({}, "light"),
  play: settlesOnLight({}, "light").play,
};

export const FollowsTheSystemWhenItsDefaultIsAuto: Story = {
  ...settlesOnLight({ defaultColorScheme: "auto" }, "auto"),
  play: settlesOnLight({ defaultColorScheme: "auto" }, "auto").play,
  beforeEach: () => systemPrefers("light"),
};

const managerOfTheChangingDefault = localStorageColorSchemeManager({
  key: storageKeys.changingDefault,
});

function ChangingDefault() {
  const [given, setGiven] = createSignal<OsechiColorScheme>("light");
  return (
    <OnItsOwnElement colorSchemeManager={managerOfTheChangingDefault} defaultColorScheme={given()}>
      <Button onClick={() => setGiven("dark")}>Default to dark</Button>
      <SchemeButtons of="the provider" />
    </OnItsOwnElement>
  );
}

export const FollowsItsDefaultWhileNothingIsStored: Story = {
  beforeEach: () => systemPrefers("dark"),
  render: () => <ChangingDefault />,
  play: async ({ canvas }) => {
    await regionSettlesOn(canvas, "light");
    await userEvent.click(canvas.getByRole("button", { name: "Default to dark" }));
    await regionSettlesOn(canvas, "dark");
    await userEvent.click(canvas.getByRole("button", { name: "Toggle in the provider" }));
    await regionSettlesOn(canvas, "light");
    await userEvent.click(canvas.getByRole("button", { name: "Clear in the provider" }));
    await regionSettlesOn(canvas, "dark");
  },
};

export const TwoProvidersFollowOneKey: Story = {
  render: () => (
    <>
      <OnItsOwnElement
        label="the first"
        colorSchemeManager={localStorageColorSchemeManager({ key: storageKeys.shared })}
      >
        <SchemeButtons of="the first" />
      </OnItsOwnElement>
      <OnItsOwnElement
        label="the second"
        colorSchemeManager={localStorageColorSchemeManager({ key: storageKeys.shared })}
      >
        <SchemeButtons of="the second" />
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Dark in the first" }));
    await waitFor(() => everyRegionIn(canvas, "dark", 2));
    await userEvent.click(canvas.getByRole("button", { name: "Clear in the second" }));
    await waitFor(() => everyRegionIn(canvas, "light", 2));
  },
};

function SchemeButtonsThatKeepTransitions() {
  const { setColorScheme } = createColorScheme({ keepTransitions: true });
  return <Button onClick={() => setColorScheme("light")}>Light, keeping transitions</Button>;
}

function SchemeButtonsThatStopTransitions() {
  const { setColorScheme } = createColorScheme();
  return <Button onClick={() => setColorScheme("dark")}>Dark, stopping transitions</Button>;
}

function addsOfTheTransitionStop(): { count: () => number; stop: () => void } {
  let added = 0;
  const watch = new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (node instanceof Element && node.matches('style[data-osechi-rules="transition-stop"]')) {
          added += 1;
        }
      }
    }
  });
  watch.observe(document.body, { childList: true, subtree: true });
  return { count: () => added, stop: () => watch.disconnect() };
}

const resolvedSection = "Resolved section";
const resolvedTones = { light: "rgb(255, 235, 200)", dark: "rgb(40, 40, 90)" };
const resolvedInk = { light: "rgb(0, 0, 0)", dark: "rgb(255, 255, 255)" };

function ResolvedBox(props: { label: string }) {
  return (
    <Box
      aria-label={props.label}
      style={{
        "background-color": "var(--story-tone, rgb(200, 200, 200))",
        "padding-left": "var(--story-gap, 0px)",
        color: "var(--story-ink, rgb(0, 0, 0))",
      }}
    >
      {props.label}
    </Box>
  );
}

export const AResolverGivesVariablesForBothSchemesAndEachOne: Story = {
  render: (args) => (
    <OnItsOwnElement
      {...args}
      label={resolvedSection}
      cssVariablesSelector={`[aria-label="${resolvedSection}"]`}
      defaultColorScheme="light"
      colorSchemeManager={localStorageColorSchemeManager({ key: storageKeys.mounted })}
      cssVariablesResolver={() => ({
        variables: { "--story-gap": "24px" },
        light: { "--story-tone": resolvedTones.light, "--story-ink": resolvedInk.light },
        dark: { "--story-tone": resolvedTones.dark, "--story-ink": resolvedInk.dark },
      })}
    >
      <ResolvedBox label="Box in the provider's scheme" />
      <div {...{ [colorSchemeAttribute]: "dark" }}>
        <ResolvedBox label="Box in a dark island" />
      </div>
      <SchemeButtons of="the resolved section" />
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const own = canvas.getByLabelText("Box in the provider's scheme");
    const island = canvas.getByLabelText("Box in a dark island");
    await waitFor(() => expect(own).toHaveStyle({ backgroundColor: resolvedTones.light }));
    await expect(own).toHaveStyle({ paddingLeft: "24px" });
    await expect(island).toHaveStyle({ backgroundColor: resolvedTones.dark });
    await userEvent.click(canvas.getByRole("button", { name: "Dark in the resolved section" }));
    await waitFor(() => expect(own).toHaveStyle({ backgroundColor: resolvedTones.dark }));
    await expect(island).toHaveStyle({ backgroundColor: resolvedTones.dark });
  },
};

export const ASchemeChangeStopsTransitionsUnlessKept: Story = {
  render: (args) => (
    <OnItsOwnElement
      {...args}
      colorSchemeManager={localStorageColorSchemeManager({ key: storageKeys.shared })}
    >
      <SchemeButtonsThatStopTransitions />
      <SchemeButtonsThatKeepTransitions />
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const adds = addsOfTheTransitionStop();
    try {
      await userEvent.click(canvas.getByRole("button", { name: "Dark, stopping transitions" }));
      await waitFor(() => expect(adds.count()).toBe(1));
      await userEvent.click(canvas.getByRole("button", { name: "Light, keeping transitions" }));
      await regionSettlesOn(canvas, "light");
      await new Promise((resolve) => setTimeout(resolve, 100));
      await expect(adds.count()).toBe(1);
    } finally {
      adds.stop();
    }
  },
};

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

async function regionSettlesOn(canvas: Canvas, scheme: string): Promise<void> {
  await waitFor(() =>
    expect(canvas.getByRole("region")).toHaveAttribute(colorSchemeAttribute, scheme),
  );
}

async function everyRegionIn(canvas: Canvas, scheme: string, count?: number): Promise<void> {
  const regions = canvas.getAllByRole("region");
  if (count !== undefined) await expect(regions).toHaveLength(count);
  for (const region of regions) await expect(region).toHaveAttribute(colorSchemeAttribute, scheme);
}

type Press = readonly [button: string, scheme: string, stored: OsechiColorScheme | undefined];

async function pressAndSee(canvas: Canvas, key: string, presses: readonly Press[]) {
  for (const [button, scheme, kept] of presses) {
    await userEvent.click(canvas.getByRole("button", { name: button }));
    await waitFor(() => everyRegionIn(canvas, scheme));
    for (const chosen of canvas.getAllByRole("status")) {
      await expect(chosen).toHaveTextContent(scheme);
    }
    await expect(localStorage.getItem(key) ?? undefined).toBe(kept);
  }
}

export const KeepsAManagerWrittenInTheProp: Story = {
  render: () => (
    <OnItsOwnElement
      colorSchemeManager={localStorageColorSchemeManager({ key: storageKeys.inline })}
    >
      <SchemeButtons of="the provider" />
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    await pressAndSee(canvas, storageKeys.inline, [
      ["Dark in the provider", "dark", "dark"],
      ["Toggle in the provider", "light", "light"],
      ["Toggle in the provider", "dark", "dark"],
      ["Clear in the provider", "light", undefined],
    ]);
  },
};

const callsOfTheCustomManager: string[] = [];

function customManager(): OsechiColorSchemeManager {
  const calls = callsOfTheCustomManager;
  calls.length = 0;
  let held: OsechiColorScheme | undefined;
  return {
    get: (defaultValue) => {
      calls.push(`get ${defaultValue}`);
      return held ?? defaultValue;
    },
    set: (value) => {
      held = value;
      calls.push(`set ${value}`);
    },
    clear: () => {
      held = undefined;
      calls.push("clear");
    },
    subscribe: () => void calls.push("subscribe"),
    unsubscribe: () => void calls.push("unsubscribe"),
  };
}

export const FollowsAManagerOfTheReferencesShape: Story = {
  render: () => (
    <OnItsOwnElement colorSchemeManager={customManager()}>
      <SchemeButtons of="the provider" />
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    await regionSettlesOn(canvas, "light");
    await expect(callsOfTheCustomManager).toEqual(["get light", "subscribe"]);
    await userEvent.click(canvas.getByRole("button", { name: "Dark in the provider" }));
    await regionSettlesOn(canvas, "dark");
    await expect(callsOfTheCustomManager.at(-1)).toBe("set dark");
    await userEvent.click(canvas.getByRole("button", { name: "Clear in the provider" }));
    await regionSettlesOn(canvas, "light");
    await expect(callsOfTheCustomManager.at(-1)).toBe("clear");
  },
};

export const SharesThePageKeyWhenGivenNone: Story = {
  render: () => (
    <>
      <OnItsOwnElement label="the first">
        <SchemeButtons of="the first" />
      </OnItsOwnElement>
      <OnItsOwnElement label="the second">
        <SchemeButtons of="the second" />
      </OnItsOwnElement>
    </>
  ),
  play: async ({ canvas }) => {
    await pressAndSee(canvas, pageStorageKey, [
      ["Dark in the first", "dark", "dark"],
      ["Toggle in the second", "light", "light"],
      ["Toggle in the first", "dark", "dark"],
      ["Clear in the second", "light", undefined],
    ]);
  },
};

const outerManager = localStorageColorSchemeManager({ key: storageKeys.outer });

export const NestedProviderPassesTheSchemeOn: Story = {
  render: () => (
    <OnItsOwnElement colorSchemeManager={outerManager}>
      <OsechiProvider theme={createTheme({ spacing: { md: themedPadding } })}>
        <SchemeButtons of="the inner provider" />
      </OsechiProvider>
    </OnItsOwnElement>
  ),
  play: async ({ canvas }) => {
    const ofThePage = schemeOn(document.documentElement);

    await regionSettlesOn(canvas, "light");
    await userEvent.click(canvas.getByRole("button", { name: "Dark in the inner provider" }));
    await regionSettlesOn(canvas, "dark");
    await expect(canvas.getByRole("status")).toHaveTextContent("dark");
    await expect(schemeOn(document.documentElement)).toBe(ofThePage);
    await userEvent.click(canvas.getByRole("button", { name: "Clear in the inner provider" }));
    await regionSettlesOn(canvas, "light");
  },
};

function RootThatMountsLater() {
  const [shown, setShown] = createSignal(false);
  const [root, setRoot] = createSignal<HTMLElement>();
  return (
    <OsechiProvider forceColorScheme="dark" getRootElement={root}>
      <Button onClick={() => setShown(true)}>Show the root</Button>
      <Show when={shown()}>
        <section aria-label={schemeRoot} ref={setRoot} />
      </Show>
    </OsechiProvider>
  );
}

export const WritesOnARootThatMountsLater: Story = {
  render: () => <RootThatMountsLater />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show the root" }));
    await regionSettlesOn(canvas, "dark");
  },
};

const managerOfTheForced = localStorageColorSchemeManager({ key: storageKeys.forced });

function SeenSchemes() {
  const { colorScheme } = createColorScheme();
  let seen: HTMLOutputElement | undefined;
  createEffect(colorScheme, (scheme) => seen?.append(`${scheme} `));
  return <output aria-label="Seen by an effect" ref={(node) => (seen = node)} />;
}

function ForcedThenFree() {
  const [forced, setForced] = createSignal<OsechiComputedColorScheme | undefined>("light");
  return (
    <OnItsOwnElement
      colorSchemeManager={managerOfTheForced}
      defaultColorScheme="auto"
      forceColorScheme={forced()}
    >
      <Button onClick={() => setForced((now) => (now === undefined ? "light" : undefined))}>
        Force or free
      </Button>
      <SeenSchemes />
    </OnItsOwnElement>
  );
}

export const GivesTheStoredSchemeWhenTheForceIsLifted: Story = {
  beforeEach: () => {
    localStorage.setItem(storageKeys.forced, "dark");
  },
  render: () => <ForcedThenFree />,
  play: async ({ canvas }) => {
    const forceOrFree = canvas.getByRole("button", { name: "Force or free" });

    await regionSettlesOn(canvas, "light");
    await userEvent.click(forceOrFree);
    await regionSettlesOn(canvas, "dark");
    await userEvent.click(forceOrFree);
    await regionSettlesOn(canvas, "light");
    await userEvent.click(forceOrFree);
    await regionSettlesOn(canvas, "dark");
    await expect(canvas.getByRole("status")).toHaveTextContent(/^light dark light dark$/);
  },
};

const managerOfTheMounted = localStorageColorSchemeManager({ key: storageKeys.mounted });

function Mounted() {
  const [mounted, setMounted] = createSignal(false);
  return (
    <>
      <Button onClick={() => setMounted((now) => !now)}>Mount or unmount</Button>
      <Show when={mounted()}>
        <OnItsOwnElement colorSchemeManager={managerOfTheMounted}>
          <SchemeButtons of="the mounted provider" />
        </OnItsOwnElement>
      </Show>
    </>
  );
}

export const LeavesNoStorageListener: Story = {
  render: () => <Mounted />,
  play: async ({ canvas }) => {
    const added = spyOn(window, "addEventListener");
    const removed = spyOn(window, "removeEventListener");
    const storageListeners = (calls: unknown[][]) =>
      calls.filter(([type]) => type === "storage").map(([, listener]) => listener);
    const toggle = canvas.getByRole("button", { name: "Mount or unmount" });

    await userEvent.click(toggle);
    await waitFor(() => expect(storageListeners(added.mock.calls)).toHaveLength(1));
    await expect(storageListeners(removed.mock.calls)).toEqual([]);
    await userEvent.click(toggle);
    await waitFor(() =>
      expect(storageListeners(removed.mock.calls)).toEqual(storageListeners(added.mock.calls)),
    );
    added.mockRestore();
    removed.mockRestore();
  },
};
