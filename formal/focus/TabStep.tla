---- MODULE TabStep ----
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES stops, from, atStop, backwards, at, pressed
vars == <<stops, from, atStop, backwards, at, pressed>>

Taking == {stop \in DOMAIN stops : stops[stop]}

Least(set) == CHOOSE stop \in set : \A other \in set : stop <= other

Greatest(set) == CHOOSE stop \in set : \A other \in set : stop >= other

Others == IF atStop THEN Taking \ {from} ELSE Taking

Ahead ==
  IF backwards THEN {stop \in Others : stop < from \/ (~atStop /\ stop = from)}
  ELSE {stop \in Others : stop > from}

Nearest(set) == IF backwards THEN Greatest(set) ELSE Least(set)

Target ==
  IF Others = {} THEN 0
  ELSE IF Ahead # {} THEN Nearest(Ahead)
  ELSE Nearest(Others)

Init ==
  /\ stops \in UNION {[1..count -> BOOLEAN] : count \in 0..3}
  /\ from \in 0..Len(stops)
  /\ atStop \in BOOLEAN
  /\ atStop => from \in Taking
  /\ backwards \in BOOLEAN
  /\ at = 0
  /\ pressed = FALSE

press ==
  /\ ~pressed
  /\ pressed' = TRUE
  /\ at' = Target
  /\ UNCHANGED <<stops, from, atStop, backwards>>

Next == press

Spec == Init /\ [][Next]_vars

Moved == at # 0

Between(stop) ==
  IF backwards THEN stop > at /\ (stop < from \/ (~atStop /\ stop = from))
  ELSE stop > from /\ stop < at

Wrapped == Moved /\ at \notin Ahead

tabLandsOnlyOnAStopThatTakesFocus == Moved => at \in Taking

tabStaysOnlyWhenNoOtherStopTakesFocus == (pressed /\ ~Moved) => Others = {}

tabPassesOverNoStopThatTakesFocus ==
  (Moved /\ ~Wrapped) => \A stop \in Others : ~Between(stop)

tabWrapsOnlyPastTheLastStop == Wrapped => Ahead = {}

aWrapReachesTheFarEnd ==
  Wrapped => \A stop \in Others : IF backwards THEN stop <= at ELSE stop >= at

focusStaysUntilAPress == ~pressed => ~Moved
====
