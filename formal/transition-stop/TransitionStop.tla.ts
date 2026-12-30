import { TLA } from "tla";
import { stopAfter, type StopEvent } from "#/packages/core/src/transition-stop.ts";

let alive = true;
let keeps = false;
let stopped = false;

const take = (event: StopEvent, aliveAfter = alive) => {
  const next = stopAfter({ alive, keeps, stopped }, event);
  if (next.alive !== aliveAfter) throw new Error("mountAndUnmountAloneMoveTheComponent");
  if (next.keeps !== keeps) throw new Error("onlyTheAppSwitchesKeepTransitions");
  alive = next.alive;
  stopped = next.stopped;
};

export const mount = () => {
  if (alive) return;
  take("mount", true);
  if (stopped) throw new Error("aMountStartsNoStop");
};

export const change = () => {
  const stops = alive && !keeps;
  const before = stopped;
  take("change");
  if (stops && !stopped) throw new Error("aChangeStopsTransitionsOfALiveUnkept");
  if (!stops && stopped !== before) throw new Error("aChangeStopsNothingWhenKeptOrGone");
};

export const serverChange = () => {
  const before = stopped;
  take("serverChange");
  if (stopped !== before) throw new Error("aChangeOnTheServerLeavesTheStop");
};

export const settle = () => {
  if (!stopped) return;
  take("settle");
  if (stopped) throw new Error("aSettledStopIsOver");
};
TLA.fair(settle);

export const unmount = () => {
  if (!alive) return;
  take("unmount", false);
};

export const toggleKeep = () => {
  keeps = !keeps;
};

export const aGoneSchemeHoldsNoStop = () => alive || !stopped;

const nothingIsStopped = () => !stopped;

export const aStopAlwaysEnds = TLA.leadsTo(() => !nothingIsStopped(), nothingIsStopped);
