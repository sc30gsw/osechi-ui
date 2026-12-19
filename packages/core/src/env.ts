import { type Accessor, createContext, useContext } from "solid-js";

/** @public */
export type OsechiEnv = "default" | "test";

export const EnvContext = createContext<Accessor<OsechiEnv>>(() => "default");

/** @public */
export function createEnv(): Accessor<OsechiEnv> {
  return useContext(EnvContext);
}
