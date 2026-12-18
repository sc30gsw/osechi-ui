---- MODULE BringBack ----
EXTENDS Naturals, Sequences, FiniteSets

Sides == {"inside", "before", "after"}

VARIABLES guards, side, fromOutsideThePage, stops, focus, at, decided
vars == <<guards, side, fromOutsideThePage, stops, focus, at, decided>>

Taking == {stop \in DOMAIN stops : stops[stop]}

Least(set) == CHOOSE stop \in set : \A other \in set : stop <= other

Greatest(set) == CHOOSE stop \in set : \A other \in set : stop >= other

Edge ==
  IF ~guards \/ side = "inside" THEN "none"
  ELSE IF side = "before" /\ ~fromOutsideThePage THEN "last"
  ELSE "first"

Moved ==
  IF Edge = "none" THEN "landed"
  ELSE IF Taking = {} THEN "container"
  ELSE "stop"

Stop ==
  IF Moved # "stop" THEN 0
  ELSE IF Edge = "last" THEN Greatest(Taking)
  ELSE Least(Taking)

Init ==
  /\ guards \in BOOLEAN
  /\ side \in Sides
  /\ fromOutsideThePage \in BOOLEAN
  /\ stops \in UNION {[1..count -> BOOLEAN] : count \in 0..3}
  /\ focus = "landed"
  /\ at = 0
  /\ decided = FALSE

bringBack ==
  /\ ~decided
  /\ decided' = TRUE
  /\ focus' = Moved
  /\ at' = Stop
  /\ UNCHANGED <<guards, side, fromOutsideThePage, stops>>

Next == bringBack

Spec == Init /\ [][Next]_vars

OnAStop == focus = "stop"

neverANonFocusableStop == OnAStop => at \in Taking

focusMovesOnlyForAGuardingTrapThatLostIt ==
  focus # "landed" => guards /\ side # "inside"

aGuardingTrapThatLostFocusTakesItBack ==
  (decided /\ guards /\ side # "inside") => focus # "landed"

theFirstStopForAfterAndFromOutsideThePage ==
  (OnAStop /\ (side = "after" \/ fromOutsideThePage)) => \A stop \in Taking : at <= stop

theLastStopForBefore ==
  (OnAStop /\ side = "before" /\ ~fromOutsideThePage) => \A stop \in Taking : at >= stop

theContainerOnlyWhenNoStopTakesFocus == focus = "container" => Taking = {}

aStopIsNamedOnlyWhileFocusIsOnIt == (at # 0) = OnAStop
====
