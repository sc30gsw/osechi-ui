import { untrack } from "solid-js";
import { isAtOrUnder } from "#/src/internal-paths.ts";

type Listener = (value: unknown) => void;

type FieldWrites = {
  readonly field: (path: string) => FormField;
  readonly tell: (path?: string) => void;
};

export type FormField = {
  readonly form: object;
  readonly path: string;
  readonly value: () => unknown;
  readonly newest: () => unknown;
  readonly onWrite: (listener: Listener) => () => void;
};

const formField = Symbol.for("osechi-form-field");

export function createFieldWrites(
  valueAt: (path: string) => unknown,
  newestAt: (path: string) => unknown,
): FieldWrites {
  const form = {};
  const listeners = new Map<Listener, string>();
  return {
    field: (path) => ({
      form,
      path,
      value: () => valueAt(path),
      newest: () => untrack(() => newestAt(path)),
      onWrite: (listener) => {
        listeners.set(listener, path);
        return () => {
          listeners.delete(listener);
        };
      },
    }),
    tell: (written) => {
      for (const [listener, path] of Array.from(listeners)) {
        if (!listeners.has(listener)) continue;
        if (written === undefined || isAtOrUnder(path, written) || isAtOrUnder(written, path)) {
          untrack(() => {
            listener(newestAt(path));
          });
        }
      }
    },
  };
}

export function withFormField<Handler extends object>(handler: Handler, field: FormField): Handler {
  return Object.defineProperty(handler, formField, { value: field });
}

export function formFieldOf(handler: unknown): FormField | undefined {
  return typeof handler === "function" ? Reflect.get(handler, formField) : undefined;
}

export function isSameField(left: FormField | undefined, right: FormField | undefined): boolean {
  return left?.form === right?.form && left?.path === right?.path;
}
