import { latest, NotReadyError } from "solid-js";

export function newestOf<Value>(read: () => Value, whileItLoads: () => Value): Value | undefined {
  try {
    return latest(read);
  } catch (error) {
    return error instanceof NotReadyError ? whileItLoads() : undefined;
  }
}
