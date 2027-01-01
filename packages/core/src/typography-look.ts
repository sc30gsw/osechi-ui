import { perScheme } from "#/src/color-table.ts";
import { noPartCondition } from "#/src/stable-class.ts";
import { typographyClass } from "#/src/typography-class.ts";

type Declarations = Readonly<Record<string, string>>;

const spacing = (size: "xs" | "sm" | "md" | "lg" | "xl") => `var(--osechi-spacing-${size})`;
const separator = "0.0625rem solid var(--osechi-color-separator)";
const noTaskList = ':not([data-type="taskList"])';
const lists = `:where(ul,ol):where(${noTaskList})`;
const nestedLists = `:where(li)>:where(ul,ol)${noTaskList}`;
const headingLevels = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;
const headings = `:where(${headingLevels.join(",")})`;
const headingSpace = { h1: 1.75, h2: 1.5, h3: 1.25, h4: 1.25, h5: 1.25, h6: 1.25 };

export const typographyStyles: readonly (readonly [
  selector: string,
  declarations: Declarations,
  pseudoElement?: "::before" | "::-webkit-details-marker",
])[] = [
  [":first-child", { "margin-top": "0" }],
  [":last-child", { "margin-bottom": "0" }],
  [
    headings,
    {
      "font-family": "var(--osechi-font-family-headings)",
      "letter-spacing": "-0.025em",
      "margin-bottom": `calc(0.8 * ${spacing("xs")})`,
      "text-wrap": "var(--osechi-text-wrap-headings)",
    },
  ],
  ...headingLevels.map((level): readonly [string, Declarations] => [
    `:where(${level})`,
    {
      "font-size": `var(--osechi-font-size-${level})`,
      "font-weight": `var(--osechi-font-weight-${level},var(--osechi-font-weight-headings))`,
      "line-height": `var(--osechi-line-height-${level})`,
      "margin-top": `calc(${headingSpace[level]} * ${spacing("xl")})`,
    },
  ]),
  [`${headings}+${headings}`, { "margin-top": "0" }],
  [":where(p)", { "margin-bottom": spacing("lg"), "margin-top": "0" }],
  [":where(p:has(+ :is(ol,ul)))", { "margin-bottom": spacing("xs") }],
  [":where(strong,b)", { "font-weight": "var(--osechi-font-weight-bold)" }],
  [
    ":where(a)",
    {
      color: "inherit",
      "font-weight": "var(--osechi-font-weight-medium)",
      "text-decoration-line": "underline",
      "text-underline-offset": "0.25rem",
    },
  ],
  [
    ":where(img)",
    {
      "border-radius": "var(--osechi-radius-xl)",
      "margin-bottom": spacing("xs"),
      "max-width": "100%",
    },
  ],
  [":where(img[width][height])", { height: "auto" }],
  [
    ":where(mark)",
    {
      "background-color": perScheme(
        "var(--osechi-color-yellow-2)",
        "color-mix(in oklab,var(--osechi-color-yellow-6) 30%,transparent)",
      ),
      "border-radius": "var(--osechi-radius-sm)",
      color: "inherit",
    },
  ],
  [
    ":where(hr)",
    { border: "0", "border-top": separator, "margin-block": "2rem", "margin-inline": "0" },
  ],
  [
    ":where(kbd)",
    {
      "background-color": "var(--osechi-color-default)",
      "border-radius": "var(--osechi-radius-lg)",
      color: "var(--osechi-color-text)",
      "font-family": "inherit",
      "font-size": "var(--osechi-font-size-sm)",
      "font-weight": "var(--osechi-font-weight-medium)",
      "padding-block": "0.125rem",
      "padding-inline": "0.5rem",
    },
  ],
  [
    ":where(code)",
    {
      "background-color": "var(--osechi-color-surface-muted, var(--osechi-color-default))",
      "border-radius": "var(--osechi-radius-md)",
      color: "var(--osechi-color-text)",
      "font-family": "var(--osechi-font-family-monospace)",
      "font-size": "var(--osechi-font-size-sm)",
      "padding-block": "0.125rem",
      "padding-inline": "0.375rem",
    },
  ],
  [
    ":where(pre)",
    {
      "background-color": "var(--osechi-color-surface-muted, var(--osechi-color-default))",
      "border-radius": "var(--osechi-radius-xl)",
      "font-family": "var(--osechi-font-family-monospace)",
      "font-size": "var(--osechi-font-size-sm)",
      "line-height": "1.625",
      "margin-block": spacing("md"),
      "margin-inline": "0",
      "overflow-x": "auto",
      padding: spacing("md"),
    },
  ],
  [
    ":where(pre code)",
    { "background-color": "transparent", "border-radius": "0", color: "inherit", padding: "0" },
  ],
  [
    lists,
    {
      "list-style-position": "outside",
      "margin-bottom": spacing("lg"),
      "margin-top": "0",
      "padding-inline-start": "1.5rem",
    },
  ],
  [`${lists}>:where(li+li)`, { "margin-top": "0.5rem" }],
  [nestedLists, { "margin-bottom": "0", "margin-top": "0.5rem" }],
  [
    ":where(table)",
    {
      "border-collapse": "collapse",
      "caption-side": "bottom",
      "font-size": "var(--osechi-font-size-sm)",
      "line-height": "var(--osechi-line-height-sm)",
      "margin-bottom": spacing("md"),
      width: "100%",
    },
  ],
  [":where(caption)", { color: "var(--osechi-color-muted)", "margin-top": spacing("xs") }],
  [":where(th,td)", { padding: `${spacing("sm")} ${spacing("md")}` }],
  [":where(th)", { "font-weight": "var(--osechi-font-weight-medium)", "text-align": "start" }],
  [":where(td,thead th)", { "border-bottom": separator }],
  [":where(tfoot th)", { "border-top": separator }],
  [":where(tr:last-of-type td)", { "border-bottom": "0" }],
  [
    ":where(details)",
    {
      border: separator,
      "border-radius": "var(--osechi-radius-xl)",
      "margin-bottom": spacing("md"),
      "padding-inline": spacing("md"),
    },
  ],
  [":where(details[open])", { "padding-bottom": spacing("sm") }],
  [
    ":where(summary)",
    {
      "align-items": "center",
      "border-radius": "inherit",
      cursor: "var(--osechi-cursor-type)",
      display: "flex",
      "font-weight": "var(--osechi-font-weight-medium)",
      gap: spacing("xs"),
      "list-style": "none",
      "margin-inline": `calc(-1 * ${spacing("md")})`,
      padding: `${spacing("sm")} ${spacing("md")}`,
    },
  ],
  [":where(summary)", { display: "none" }, "::-webkit-details-marker"],
  [
    ":where(summary)",
    {
      "border-block": "0.3125rem solid transparent",
      "border-inline-start": "0.375rem solid currentColor",
      content: '""',
      "flex-shrink": "0",
    },
    "::before",
  ],
  [":where(summary:active)", { "background-color": "var(--osechi-color-default)" }],
  [
    ":where(a,summary):focus-visible",
    { outline: "0.125rem solid var(--osechi-color-primary-6)", "outline-offset": "0.125rem" },
  ],
  [
    ":where(details[open])>:where(summary)",
    {
      "border-block-end": "0",
      "border-block-start": "0.375rem solid currentColor",
      "border-inline": "0.3125rem solid transparent",
    },
    "::before",
  ],
  [
    ":where(blockquote)",
    {
      "border-inline-start": "0.25rem solid var(--osechi-color-border)",
      color: "var(--osechi-color-muted)",
      "font-style": "italic",
      "margin-block": spacing("md"),
      "margin-inline": "0",
      "padding-inline-start": "1rem",
    },
  ],
  [
    ":where(blockquote cite)",
    {
      display: "block",
      "font-size": "var(--osechi-font-size-sm)",
      "font-style": "normal",
      "line-height": "var(--osechi-line-height-sm)",
      "margin-top": "0.5rem",
    },
  ],
];

export function typographyRules(): string {
  return typographyStyles
    .map(([selector, declarations, pseudoElement = ""]) => {
      const body = Object.entries(declarations).map(([property, value]) => `${property}:${value}`);
      return `.${typographyClass} ${selector}${noPartCondition}${pseudoElement}{${body.join(";")}}`;
    })
    .join("\n");
}
