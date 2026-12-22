import { expectTypeOf, test } from "vite-plus/test";
import type { InputBaseProps, InputProps, InputWrapperProps, TextInputProps } from "#/src/index.ts";

type Label = NonNullable<InputWrapperProps["labelProps"]>;
type Description = NonNullable<InputWrapperProps["descriptionProps"]>;
type ErrorMessage = NonNullable<InputWrapperProps["errorProps"]>;
type Success = NonNullable<InputWrapperProps["successProps"]>;
type Section = NonNullable<InputProps["leftSectionProps"]>;
type Root = NonNullable<InputProps["wrapperProps"]>;

test("labelProps take the props of an Input.Label, another element among them, and refuse what it does not take", () => {
  expectTypeOf<{ component: "h2"; c: "red"; size: "lg"; required: true }>().toExtend<Label>();
  expectTypeOf<{ for: string; class: string; "data-given": string }>().toExtend<Label>();
  expectTypeOf<{ component: 5 }>().not.toExtend<Label>();
  expectTypeOf<{ children: "Mail" }>().not.toExtend<Label>();
  expectTypeOf<Label>().not.toHaveProperty("href");
});

test("the props of a message take its style props and its size, and no component or children", () => {
  for (const each of [
    expectTypeOf<Description>(),
    expectTypeOf<ErrorMessage>(),
    expectTypeOf<Success>(),
  ]) {
    each.toHaveProperty("c");
    each.toHaveProperty("size");
    each.not.toHaveProperty("component");
    each.not.toHaveProperty("required");
  }
  expectTypeOf<{ children: "Helps" }>().not.toExtend<Description>();
});

test("the props of a section and of the root are those of a div, with no style prop, component or size", () => {
  for (const each of [expectTypeOf<Section>(), expectTypeOf<Root>()]) {
    each.toHaveProperty("title");
    each.toHaveProperty("onClick");
    each.not.toHaveProperty("c");
    each.not.toHaveProperty("component");
    each.not.toHaveProperty("size");
  }
  expectTypeOf<{ children: "L" }>().not.toExtend<Section>();
});

test("each component takes the part props of the parts it has", () => {
  type Messages = "labelProps" | "descriptionProps" | "errorProps" | "successProps";
  type Field = "leftSectionProps" | "rightSectionProps" | "wrapperProps";
  type Given<Props> = Extract<keyof Props, Messages | Field>;
  expectTypeOf<Given<InputWrapperProps>>().toEqualTypeOf<Messages>();
  expectTypeOf<Given<InputProps>>().toEqualTypeOf<Field>();
  expectTypeOf<Given<InputBaseProps>>().toEqualTypeOf<Messages | Field>();
  expectTypeOf<Given<TextInputProps>>().toEqualTypeOf<Messages | Field>();
});
