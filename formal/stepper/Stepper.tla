---- MODULE Stepper ----
EXTENDS Naturals

VARIABLES owner, linear, active, count, completed
vars == <<owner, linear, active, count, completed>>

Most == 3
Counts == 0..Most
Indexes == 0..(Most + 1)

End == IF completed THEN count ELSE count - 1

Shown ==
  IF active < count THEN "step"
  ELSE IF completed THEN "completed"
  ELSE "nothing"

Selectable(step) == step < count /\ (~linear \/ step < active)

Init ==
  /\ owner \in {"own", "app"}
  /\ linear \in BOOLEAN
  /\ active \in Indexes
  /\ count \in Counts
  /\ completed \in BOOLEAN

Ask(index) ==
  /\ active' = index
  /\ UNCHANGED <<owner, linear, count, completed>>

Refuse == UNCHANGED vars

Press(step) == owner = "own" /\ Selectable(step) /\ Ask(step)
Take(step) == owner = "app" /\ Selectable(step) /\ Ask(step)
RefusePress(step) == owner = "app" /\ Selectable(step) /\ Refuse
Set(index) == Ask(index)

NextIndex == IF count > 0 /\ active < End THEN active + 1 ELSE active
PreviousIndex == IF active > 0 THEN active - 1 ELSE active
LastIndex == IF count > 0 THEN count - 1 ELSE active
CompleteIndex == IF count > 0 THEN count ELSE active

next == Ask(NextIndex) /\ TRUE
previous == Ask(PreviousIndex) /\ TRUE
first == Ask(0) /\ TRUE
last == Ask(LastIndex) /\ TRUE
complete == Ask(CompleteIndex) /\ TRUE

refuse_next == owner = "app" /\ Refuse
refuse_previous == owner = "app" /\ Refuse

add ==
  /\ count < Most
  /\ count' = count + 1
  /\ UNCHANGED <<owner, linear, active, completed>>

remove ==
  /\ count > 0
  /\ count' = count - 1
  /\ UNCHANGED <<owner, linear, active, completed>>

switch ==
  /\ completed' = ~completed
  /\ UNCHANGED <<owner, linear, active, count>>

press_0 == Press(0) /\ TRUE
press_1 == Press(1) /\ TRUE
press_2 == Press(2) /\ TRUE
take_0 == Take(0) /\ TRUE
take_1 == Take(1) /\ TRUE
take_2 == Take(2) /\ TRUE
refuse_0 == RefusePress(0) /\ TRUE
refuse_1 == RefusePress(1) /\ TRUE
refuse_2 == RefusePress(2) /\ TRUE
set_0 == Set(0) /\ TRUE
set_1 == Set(1) /\ TRUE
set_2 == Set(2) /\ TRUE
set_3 == Set(3) /\ TRUE
set_4 == Set(4) /\ TRUE

Next ==
  \/ press_0 \/ press_1 \/ press_2
  \/ take_0 \/ take_1 \/ take_2
  \/ refuse_0 \/ refuse_1 \/ refuse_2
  \/ set_0 \/ set_1 \/ set_2 \/ set_3 \/ set_4
  \/ next \/ previous \/ first \/ last \/ complete
  \/ refuse_next \/ refuse_previous
  \/ add \/ remove \/ switch

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ owner \in {"own", "app"}
  /\ linear \in BOOLEAN
  /\ active \in Indexes
  /\ count \in Counts
  /\ completed \in BOOLEAN

completedShowsOnlyPastTheLastStep == Shown = "completed" => active >= count

nothingShowsOnlyWhereThereIsNothing == Shown = "nothing" => active >= count /\ ~completed

nextStopsAtTheEnd == [][next => active' = active \/ (active' = active + 1 /\ active' <= End)]_vars

completeShowsCompleted == [][complete /\ count > 0 /\ completed => Shown' = "completed"]_vars

lastShowsAStep == [][last /\ count > 0 => Shown' = "step"]_vars

stepsThatComeAndGoMoveNothing == [][count' # count => active' = active]_vars

aLinearStepperIsPressedOnlyBackwards ==
  [][(press_0 \/ press_1 \/ press_2 \/ take_0 \/ take_1 \/ take_2) /\ linear
       => active' < active]_vars

aRefusalMovesNothing ==
  [][refuse_0 \/ refuse_1 \/ refuse_2 \/ refuse_next \/ refuse_previous => active' = active]_vars
====
