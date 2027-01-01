import { $PROXY, type Accessor, createMemo, deep, mapArray } from "solid-js";

const recordsInAPart = 1000;

function isInAStore(value: unknown): boolean {
  return typeof value === "object" && value !== null && $PROXY in value;
}

function recordsOfAStore<Data>(source: Accessor<readonly Data[]>): Accessor<readonly Data[]> {
  const plain = mapArray(source, (record): Accessor<Data> =>
    isInAStore(record) ? createMemo(() => deep(record)) : () => record,
  );
  const count = createMemo(() => Math.ceil(plain().length / recordsInAPart));
  const parts = createMemo(() =>
    Array.from({ length: count() }, (_, part) =>
      createMemo(() =>
        plain()
          .slice(part * recordsInAPart, (part + 1) * recordsInAPart)
          .map((record) => record()),
      ),
    ),
  );
  return createMemo(() => parts().flatMap((part) => part()));
}

export function plainOf<Value>(value: Value): Value {
  return isInAStore(value) ? (deep(value as object) as Value) : value;
}

export function createPlainRecords<Data>(
  source: Accessor<readonly Data[]>,
): Accessor<readonly Data[]> {
  const given = createMemo(source);
  const inAStore = createMemo(() => isInAStore(given()) || given().some(isInAStore));
  const plain = createMemo(() => (inAStore() ? recordsOfAStore(given) : given));
  return createMemo(() => plain()());
}
