import { createContext, useContext } from "solid-js";

export const LeavesTabOrderContext = createContext(false);

export function useTabIndex(): (isStop: boolean) => 0 | -1 {
  const leaves = useContext(LeavesTabOrderContext);
  return (isStop) => (isStop && !leaves ? 0 : -1);
}
