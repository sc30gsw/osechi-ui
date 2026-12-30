import { latest } from "solid-js";
import { isStillLoading } from "#/src/if-loaded.ts";

export function newestOf<Value>(read: () => Value, whileItLoads: () => Value): Value | undefined {
  try {
    return latest(read);
  } catch (error) {
    return isStillLoading(error) ? whileItLoads() : undefined;
  }
}
