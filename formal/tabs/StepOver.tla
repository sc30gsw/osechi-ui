---- MODULE StepOver ----
(* The library's step over disabled tabs, packages/core/src/roving-step.ts stepPastDisabled,
   composed with the SDK's own roving step, for every list of two to four tabs, every set of
   disabled tabs, every starting tab and every move. The step the two make together must be
   the step of the roving list, formal/tabs/roving-list.ts destinationOf. Restated from the
   code; a test replays every state of this model against the real function. *)
EXTENDS RovingSpec

VARIABLES size, disabled, vertical, rightToLeft, loop, from, key, stepped
vars == <<size, disabled, vertical, rightToLeft, loop, from, key, stepped>>

List == [size |-> size, disabled |-> disabled, vertical |-> vertical,
         rightToLeft |-> rightToLeft, loop |-> loop, selectsOnMove |-> TRUE,
         deselects |-> FALSE]

IsDisabledAt(index) == index >= 0 /\ index < size /\ index \in disabled

(* walkOf *)
WalkOf ==
  IF key = ForwardKey(List) THEN [first |-> from + 1, by |-> 1, wraps |-> loop]
  ELSE IF key = BackwardKey(List) THEN [first |-> from - 1, by |-> -1, wraps |-> loop]
  ELSE IF key = "Home" THEN [first |-> 0, by |-> 1, wraps |-> FALSE]
  ELSE IF key = "End" THEN [first |-> size - 1, by |-> -1, wraps |-> FALSE]
  ELSE [first |-> from, by |-> 0, wraps |-> FALSE]

(* indexOf *)
IndexOf(walk, walked) ==
  LET reached == walk.first + walked * walk.by
  IN  IF walk.wraps THEN (reached + size) % size ELSE reached

(* walkPast *)
RECURSIVE WalkPast(_, _)
WalkPast(walk, walked) ==
  IF walked >= size THEN from
  ELSE LET index == IndexOf(walk, walked)
       IN  IF index < 0 \/ index >= size THEN from
           ELSE IF IsDisabledAt(index) THEN WalkPast(walk, walked + 1)
           ELSE index

(* stepPastDisabled *)
SteppedPast ==
  IF WalkOf.by = 0 \/ ~IsDisabledAt(IndexOf(WalkOf, 0))
  THEN [handled |-> FALSE, to |-> from]
  ELSE [handled |-> TRUE, to |-> WalkPast(WalkOf, 1)]

(* The SDK's moveIndex and stepFor, pinned in pnpm-workspace.yaml, restated: where the key
   points a step along the list the SDK moves one tab, wrapping where the list loops and
   stopping at an end where it does not; Home and End go to the first and last tab. *)
SdkStep ==
  IF key = "Home" THEN 0
  ELSE IF key = "End" THEN size - 1
  ELSE LET by == IF key = ForwardKey(List) THEN 1 ELSE IF key = BackwardKey(List) THEN -1 ELSE 0
       IN  IF by = 0 THEN from
           ELSE LET next == from + by
                IN  IF loop THEN ((next % size) + size) % size
                    ELSE IF next < 0 THEN 0 ELSE IF next > size - 1 THEN size - 1 ELSE next

ComposedStep(step) == IF step.handled THEN step.to ELSE SdkStep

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
  /\ stepped' = SteppedPast
  /\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, from, key>>

done ==
  /\ stepped # Null
  /\ UNCHANGED vars

Next == pressTheKey \/ done

Spec == Init /\ [][Next]_vars

theKeyMovesFocusWhereTheRovingListSays ==
  stepped = Null \/ ComposedStep(stepped) = DestinationOf(List, from, key)

theSdkIsLeftOnlyKeysThatPointAtAnEnabledTab ==
  stepped = Null \/ stepped.handled \/ SdkStep = from \/ IsEnabled(List, SdkStep)
====
