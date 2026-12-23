---- MODULE ClickOutside ----

Pointers == {"first", "second"}
Starts == {"none", "inside", "outside", "left"}

VARIABLES start, called
vars == <<start, called>>

Init ==
  /\ start = [pointer \in Pointers |-> "none"]
  /\ called = FALSE

Down(pointer, where) ==
  /\ start' = [start EXCEPT ![pointer] = where]
  /\ called' = FALSE

End(pointer, calls) ==
  /\ start' = [start EXCEPT ![pointer] = "none"]
  /\ called' = calls

Leave(pointer) ==
  /\ start[pointer] = "outside"
  /\ start' = [start EXCEPT ![pointer] = "left"]
  /\ called' = FALSE

downInside_first == Down("first", "inside") /\ TRUE
downInside_second == Down("second", "inside") /\ TRUE
downHidden_first == Down("first", "inside") /\ TRUE
downHidden_second == Down("second", "inside") /\ TRUE
downOutside_first == Down("first", "outside") /\ TRUE
downOutside_second == Down("second", "outside") /\ TRUE
targetLeaves_first == Leave("first") /\ TRUE
targetLeaves_second == Leave("second") /\ TRUE
upInside_first == End("first", FALSE) /\ TRUE
upInside_second == End("second", FALSE) /\ TRUE
upOutside_first == End("first", start["first"] = "outside") /\ TRUE
upOutside_second == End("second", start["second"] = "outside") /\ TRUE
upStopped_first == End("first", FALSE) /\ TRUE
upStopped_second == End("second", FALSE) /\ TRUE
cancel_first == End("first", FALSE) /\ TRUE
cancel_second == End("second", FALSE) /\ TRUE

Next ==
  \/ downInside_first \/ downInside_second
  \/ downHidden_first \/ downHidden_second
  \/ downOutside_first \/ downOutside_second
  \/ targetLeaves_first \/ targetLeaves_second
  \/ upInside_first \/ upInside_second
  \/ upOutside_first \/ upOutside_second
  \/ upStopped_first \/ upStopped_second
  \/ cancel_first \/ cancel_second

Spec == Init /\ [][Next]_vars

everyStartIsKnown == start \in [Pointers -> Starts] /\ called \in BOOLEAN

Ups(pointer) ==
  IF pointer = "first" THEN upInside_first \/ upOutside_first \/ upStopped_first
  ELSE upInside_second \/ upOutside_second \/ upStopped_second

CompletesOutside(pointer) ==
  IF pointer = "first" THEN upOutside_first ELSE upOutside_second

Cancels(pointer) == IF pointer = "first" THEN cancel_first ELSE cancel_second

onlyAPressThatStartedOutsideCalls ==
  [][called' => \E pointer \in Pointers : start[pointer] = "outside" /\ start'[pointer] = "none"]_vars

aPressOutsideThatEndsOutsideCalls ==
  [][\A pointer \in Pointers :
       (start[pointer] = "outside" /\ CompletesOutside(pointer)) => called']_vars

anEndLeavesNothingBehind ==
  [][\A pointer \in Pointers :
       (Ups(pointer) \/ Cancels(pointer)) => start'[pointer] = "none"]_vars

aPointerNeverMovesAnother ==
  [][\A pointer, other \in Pointers :
       (other # pointer /\ start'[pointer] # start[pointer]) => start'[other] = start[other]]_vars
====
