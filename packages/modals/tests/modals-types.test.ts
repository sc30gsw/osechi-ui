import { expect, expectTypeOf, test } from "vite-plus/test";
import type { ContextModalProps, ModalSettings, ModalsProviderProps } from "#/src/index.ts";
import { modals } from "#/src/index.ts";

test("the types take every Modal prop but opened, and refuse what the provider would ignore", () => {
  expectTypeOf<ModalSettings>().not.toHaveProperty("opened");
  expectTypeOf<NonNullable<ModalSettings["children"]>>().toExtend<
    NonNullable<ModalSettings["label"]>
  >();
  type Shared = NonNullable<ModalsProviderProps["modalProps"]>;
  expectTypeOf<Shared>().not.toHaveProperty("onClose");
  expectTypeOf<Shared>().not.toHaveProperty("children");
  expectTypeOf<Shared>().not.toHaveProperty("modalId");
  expectTypeOf<(props: ContextModalProps<{ name: string }>) => null>().toExtend<
    NonNullable<ModalsProviderProps["modals"]>[string]
  >();
  expect(Object.isFrozen(modals)).toBe(true);
});
