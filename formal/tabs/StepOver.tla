---- MODULE StepOver ----
EXTENDS RovingSpec

VARIABLES size, disabled, vertical, rightToLeft, loop, from, key, stepped
vars == <<size, disabled, vertical, rightToLeft, loop, from, key, stepped>>

List == [size |-> size, disabled |-> disabled, vertical |-> vertical,
         rightToLeft |-> rightToLeft, loop |-> loop, selectsOnMove |-> TRUE,
         deselects |-> FALSE]

IsDisabledAt(index) == index >= 0 /\ index < size /\ index \in disabled

WalkOf ==
  IF key = ForwardKey(List) THEN [first |-> from + 1, by |-> 1, wraps |-> loop]
  ELSE IF key = BackwardKey(List) THEN [first |-> from - 1, by |-> -1, wraps |-> loop]
  ELSE IF key = "Home" THEN [first |-> 0, by |-> 1, wraps |-> FALSE]
  ELSE IF key = "End" THEN [first |-> size - 1, by |-> -1, wraps |-> FALSE]
  ELSE [first |-> from, by |-> 0, wraps |-> FALSE]

IndexOf(walk, walked) ==
  LET reached == walk.first + walked * walk.by
  IN  IF walk.wraps THEN (reached + size) % size ELSE reached

RECURSIVE WalkPast(_, _)
WalkPast(walk, walked) ==
  IF walked >= size THEN from
  ELSE LET index == IndexOf(walk, walked)
       IN  IF index < 0 \/ index >= size THEN from
           ELSE IF IsDisabledAt(index) THEN WalkPast(walk, walked + 1)
           ELSE index

MovesToAnEnabledTab(index) == index # from /\ IsEnabled(List, index)

StepPastDisabled ==
  IF WalkOf.by = 0 \/ MovesToAnEnabledTab(IndexOf(WalkOf, 0))
  THEN [handled |-> FALSE]
  ELSE [handled |-> TRUE, to |-> WalkPast(WalkOf, 0)]

SdkMoveIndex ==
  IF key = "Home" THEN 0
  ELSE IF key = "End" THEN size - 1
  ELSE LET by == IF key = ForwardKey(List) THEN 1 ELSE IF key = BackwardKey(List) THEN -1 ELSE 0
       IN  IF by = 0 THEN from
           ELSE LET next == from + by
                IN  IF loop THEN ((next % size) + size) % size
                    ELSE IF next < 0 THEN 0 ELSE IF next > size - 1 THEN size - 1 ELSE next

ComposedStep(step) == IF step.handled THEN step.to ELSE SdkMoveIndex

Init ==
  /\ size \in 2..4
  /\ disabled \in SUBSET (0..(size - 1))
  /\ \E tab \in 0..(size - 1) : tab \notin disabled
  /\ vertical \in BOOLEAN
  /\ rightToLeft \in BOOLEAN
  /\ loop \in BOOLEAN
  /\ from \in 0..(size - 1)
  /\ key \in Moves
  /\ stepped = Null

pressTheKey ==
  /\ stepped = Null
  /\ stepped' = StepPastDisabled
  /\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, from, key>>

done ==
  /\ stepped # Null
  /\ UNCHANGED vars

Next == pressTheKey \/ done

Spec == Init /\ [][Next]_vars

theKeyMovesFocusWhereTheRovingListSays ==
  stepped = Null \/ ComposedStep(stepped) = DestinationOf(List, from, key)

theSdkIsLeftOnlyKeysThatMoveToAnEnabledTab ==
  stepped = Null \/ stepped.handled \/ IsAcross(List, key) \/ MovesToAnEnabledTab(SdkMoveIndex)
====
