import { expect, expectTypeOf, test, vi } from "vite-plus/test";
import { type FormRulesRecord, isNotEmpty, when } from "#/src/index.ts";

type Order = { delivered: boolean; street: string };

const { signal } = new AbortController();

test("when passes a field without running the rule while the condition does not hold", () => {
  const rule = vi.fn(() => "Required");

  expect(when((values: Order) => values.delivered, rule)("", order(false), "street", signal)).toBe(
    null,
  );
  expect(rule).not.toHaveBeenCalled();
});

test("when gives the rule everything it was given, and its answer back, while the condition holds", async () => {
  const values = order(true);
  const rule = vi.fn(() => "Required");
  const later = vi.fn(async () => "Taken");

  expect(when((given: Order) => given.delivered, rule)("", values, "street", signal)).toBe(
    "Required",
  );
  expect(rule).toHaveBeenCalledWith("", values, "street", signal);
  await expect(when(() => true, later)("", values, "street", signal)).resolves.toBe("Taken");
});

test("when types the values of the condition and of the rule from the field it is given for", () => {
  const rules: FormRulesRecord<Order> = {
    street: when(
      (values) => {
        expectTypeOf(values).toEqualTypeOf<Order>();
        return values.delivered;
      },
      (value) => {
        expectTypeOf(value).toEqualTypeOf<string>();
        return value === "" ? "Required" : null;
      },
    ),
    delivered: when((values) => values.street !== "", isNotEmpty("Required")),
  };

  expect(Object.keys(rules)).toEqual(["street", "delivered"]);
});

function order(delivered: boolean): Order {
  return { delivered, street: "" };
}
