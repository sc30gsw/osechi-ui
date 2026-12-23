---- MODULE Drag ----
EXTENDS Integers

Points == {-1, 0, 1, 3} \X {0, 3}
Origin == <<0, 0>>
AxisThreshold == 1
TapThreshold == 2

VARIABLES axis, threshold, filterTaps, phase, at, locked, called
setup == <<axis, threshold, filterTaps>>
vars == <<axis, threshold, filterTaps, phase, at, locked, called>>

Nothing ==
  [told |-> FALSE, first |-> FALSE, last |-> FALSE, active |-> FALSE,
   tap |-> FALSE, canceled |-> FALSE, movement |-> Origin]

Init ==
  /\ axis \in {"free", "x", "lock"}
  /\ threshold \in {0, 2}
  /\ filterTaps \in BOOLEAN
  /\ phase = "up"
  /\ at = Origin
  /\ locked = "none"
  /\ called = Nothing

Abs(n) == IF n < 0 THEN -n ELSE n
Both(v, limit) == Abs(v[1]) <= limit /\ Abs(v[2]) <= limit
Under(v, limit) == Abs(v[1]) < limit /\ Abs(v[2]) < limit

Lock(before, v) ==
  IF axis # "lock" \/ before # "none" \/ Both(v, AxisThreshold) THEN before
  ELSE IF Abs(v[1]) >= Abs(v[2]) THEN "x" ELSE "y"

Along(lock, v) ==
  LET follows == IF axis = "lock" THEN lock ELSE axis
  IN IF follows = "x" THEN <<v[1], 0>> ELSE IF follows = "y" THEN <<0, v[2]>> ELSE v

press ==
  /\ phase = "up"
  /\ phase' = IF threshold = 0 THEN "dragging" ELSE "held"
  /\ called' = IF threshold = 0
       THEN [Nothing EXCEPT !.told = TRUE, !.first = TRUE, !.active = TRUE]
       ELSE Nothing
  /\ UNCHANGED <<axis, threshold, filterTaps, at, locked>>

pressDisabled ==
  /\ phase = "up"
  /\ called' = Nothing
  /\ UNCHANGED <<axis, threshold, filterTaps, phase, at, locked>>

otherPointer ==
  /\ phase # "up"
  /\ called' = Nothing
  /\ UNCHANGED <<axis, threshold, filterTaps, phase, at, locked>>

Move(point) ==
  /\ phase # "up"
  /\ at' = point
  /\ IF phase = "held" /\ Under(point, threshold)
       THEN called' = Nothing /\ UNCHANGED <<phase, locked>>
       ELSE LET byMovement == Lock(locked, point)
            IN /\ phase' = "dragging"
               /\ locked' = Lock(byMovement, <<point[1] - at[1], point[2] - at[2]>>)
               /\ called' = [Nothing EXCEPT !.told = TRUE, !.first = (phase = "held"),
                    !.active = TRUE, !.movement = Along(byMovement, point)]
  /\ UNCHANGED setup

Over ==
  /\ phase' = "up"
  /\ at' = Origin
  /\ locked' = "none"
  /\ UNCHANGED setup

Up(point) ==
  /\ phase # "up"
  /\ called' =
       LET movement == Along(Lock(locked, point), point)
       IN IF phase = "held" /\ ~filterTaps THEN Nothing
          ELSE [Nothing EXCEPT !.told = TRUE, !.first = (phase = "held"), !.last = TRUE,
                 !.tap = filterTaps /\ Under(movement, TapThreshold), !.movement = movement]
  /\ Over

browserCancels ==
  /\ phase # "up"
  /\ called' = [Nothing EXCEPT !.told = TRUE, !.first = (phase = "held"), !.last = TRUE,
       !.canceled = TRUE, !.movement = Along(Lock(locked, at), at)]
  /\ Over

pageCancels ==
  /\ phase # "up"
  /\ called' = Nothing
  /\ Over

move_m1_0 == Move(<<-1, 0>>) /\ TRUE
move_m1_3 == Move(<<-1, 3>>) /\ TRUE
move_0_0 == Move(<<0, 0>>) /\ TRUE
move_0_3 == Move(<<0, 3>>) /\ TRUE
move_1_0 == Move(<<1, 0>>) /\ TRUE
move_1_3 == Move(<<1, 3>>) /\ TRUE
move_3_0 == Move(<<3, 0>>) /\ TRUE
move_3_3 == Move(<<3, 3>>) /\ TRUE
up_m1_0 == Up(<<-1, 0>>) /\ TRUE
up_m1_3 == Up(<<-1, 3>>) /\ TRUE
up_0_0 == Up(<<0, 0>>) /\ TRUE
up_0_3 == Up(<<0, 3>>) /\ TRUE
up_1_0 == Up(<<1, 0>>) /\ TRUE
up_1_3 == Up(<<1, 3>>) /\ TRUE
up_3_0 == Up(<<3, 0>>) /\ TRUE
up_3_3 == Up(<<3, 3>>) /\ TRUE

Next ==
  \/ press \/ pressDisabled \/ otherPointer \/ browserCancels \/ pageCancels
  \/ move_m1_0 \/ move_m1_3 \/ move_0_0 \/ move_0_3
  \/ move_1_0 \/ move_1_3 \/ move_3_0 \/ move_3_3
  \/ up_m1_0 \/ up_m1_3 \/ up_0_0 \/ up_0_3
  \/ up_1_0 \/ up_1_3 \/ up_3_0 \/ up_3_3

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ phase \in {"up", "held", "dragging"}
  /\ at \in Points
  /\ locked \in {"none", "x", "y"}
  /\ (phase = "held") => threshold = 2

aDragStaysOnItsAxis ==
  /\ axis = "x" => called.movement[2] = 0
  /\ locked # "none" => (called.movement[1] = 0 \/ called.movement[2] = 0)

aTapIsShort == called.tap => (filterTaps /\ Under(called.movement, TapThreshold))

aDragIsToldToItsEnd ==
  [][(phase = "dragging" /\ phase' = "up" /\ ~pageCancels) => called'.last]_vars

firstIsToldOnce == [][called'.first => phase # "dragging"]_vars

aPressUnderTheThresholdMovesNothing ==
  [][phase' = "held" => ~called'.told]_vars

aLockNeverChanges == [][(locked # "none" /\ phase' # "up") => locked' = locked]_vars

aDisabledPressStartsNothing == [][pressDisabled => phase' = "up"]_vars
====
