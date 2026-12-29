import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { noPartCondition } from "#/src/stable-class.ts";
import { typographyClass } from "#/src/typography-class.ts";
import { rulesThatStyleThePage } from "#/tests/page-rules.ts";

const flagged = [
  "body{--a:1}",
  "HTML{--a:1}",
  "html|body{--a:1}",
  ".a>body{margin:0}",
  ".a :where(html){--a:1}",
  ".a:is(.b, body){margin:0}",
  "*{box-sizing:border-box}",
  ":root{--a:1;background:red}",
  ":root{font-family:serif}",
  ":root{font-family:var(--osechi-font-family-monospace)}",
  ":root{font-family:var(--osechi-font-family, serif)}",
  ".a>body{font-family:var(--osechi-font-family)}",
  "[data-theme]{--osechi-font-family:serif;font-family:var(--osechi-font-family)}",
  "*{font-family:var(--osechi-font-family)}",
  ":root>*{font-family:var(--osechi-font-family)}",
  ":not(.a){font-family:var(--osechi-font-family)}",
  "[dir]{font-family:var(--osechi-font-family)}",
  ".a,*{font-family:var(--osechi-font-family)}",
  ":root{font-family:var(--osechi-font-family)!important}",
  ":root{font-family:var(--osechi-font-family) !important}",
  ":root{font-family:var(--osechi-font-family)}",
  `h1.${typographyClass}{margin:0}`,
  `.${typographyClass} h1{margin:0}`,
  `.${typographyClass} :first-child{margin:0}`,
  `.${typographyClass}~h1${noPartCondition}{margin:0}`,
  `.${typographyClass}+h1${noPartCondition}{margin:0}`,
  `.a:not(.${typographyClass}) h1{margin:0}`,
  `.a h1,.${typographyClass} h1${noPartCondition}{margin:0}`,
  "::selection{color:red}",
  ":not(.a){margin:0}",
  ":has(.a){margin:0}",
  ":is(.a, *){margin:0}",
  '[data-osechi-color-scheme="dark"]{color-scheme:dark;background:black}',
  '[data-osechi-color-scheme="dark"]{color-scheme:dark;@media all{background-color:Canvas;color:CanvasText}}',
  ":root{--a:1;@media screen{background:red}}",
  ":root{--a:1;@supports (display:grid){background:red}}",
  ":root{--a:1;@layer a{background:red}}",
  "@media screen{:root{--a:1;@media (min-width:1px){background:red}}}",
  ":root{--a:1;&{background:red}}",
  ":root{--a:1;.a{margin:0}}",
  ".a{margin:0;&:hover{margin:1px}}",
  ".a{margin:0;@media screen{margin:1px}}",
];
const passed = [
  ":root{--a:1;color-scheme:light dark}",
  '[data-osechi-color-scheme="dark"]{color-scheme:dark;--a:1}',
  ".a{margin:0}",
  ".a>*{margin:0}",
  `.${typographyClass} h1${noPartCondition}{margin:0}`,
  `.${typographyClass} :where(ul)>:where(li+li)${noPartCondition}::before{margin:0}`,
  "body .a{margin:0}",
  ".a:not(body){margin:0}",
  ".a:has(>img){margin:0}",
  ".a:nth-child(odd):lang(en){margin:0}",
  '[class~="a"]{margin:0}',
  ':where([class^="a"], [class*=" a"])[hidden]{display:none}',
  "@media screen{@supports (display:grid){@layer a{.a{margin:0}:root{--a:1}}}}",
  "@keyframes a{from{margin:0}50%{margin:1px}}",
];

function problemsOf(css: string): string[] {
  return rulesThatStyleThePage(postcss.parse(css));
}

test.each(flagged)(
  "the page rule flags %s once: a subject that names an element type outside the class of Typography, alone or in a branch of :is() or :where(), a selector that reaches out of that class or takes the parts of the library in it, a selector that requires no class beside more than custom properties and color-scheme, or a rule or at-rule nested in a style rule",
  { tags: ["rule:library-styles-page-own"] },
  (css) => {
    expect(problemsOf(css)).toHaveLength(1);
  },
);

test.each(passed)("the page rule passes %s", (css) => {
  expect(problemsOf(css)).toEqual([]);
});
