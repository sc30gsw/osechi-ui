import { createContext, useContext } from "solid-js";

/** True below an input whose text keeps the focus while its calendar is pressed. */
export const LeavesTabOrderContext = createContext(false);

export function useTabIndex(): (isStop: boolean) => 0 | -1 {
  const leaves = useContext(LeavesTabOrderContext);
  return (isStop) => (isStop && !leaves ? 0 : -1);
}
