import { type Accessor, createContext, useContext } from "solid-js";

export type OsechiEnv = "default" | "test";

export const EnvContext = createContext<Accessor<OsechiEnv>>(() => "default");

export function createEnv(): Accessor<OsechiEnv> {
  return useContext(EnvContext);
}
