---- MODULE DrawerSwipe ----
EXTENDS Integers

Size == 8
Travels == {-4, 0, 1, 4}
Speeds == {"still", "closing", "opening"}
FlickCarries == 2

VARIABLES snaps, refuses, opened, snap, finger, from, offset, said
setup == <<snaps, refuses>>
vars == <<snaps, refuses, opened, snap, finger, from, offset, said>>

Points == IF snaps THEN {"half", "full"} ELSE {"full"}
RestAt(point) == IF point = "half" THEN Size \div 2 ELSE 0
Default == IF snaps THEN "half" ELSE "full"
Lowest == IF snaps THEN Size \div 2 ELSE 0
Rest == RestAt(snap)

Init ==
  /\ snaps \in BOOLEAN
  /\ refuses \in BOOLEAN
  /\ opened = FALSE
  /\ snap = Default
  /\ finger = "up"
  /\ from = 0
  /\ offset = Rest
  /\ said = "nothing"

Max(a, b) == IF a > b THEN a ELSE b
Far(a, b) == IF a > b THEN a - b ELSE b - a

PulledFrom == IF finger = "dragging" THEN from ELSE Rest

Moved(travel) == Max(0, PulledFrom + travel)

Projected(speed) ==
  IF ~snaps THEN offset
  ELSE IF speed = "closing" THEN offset + FlickCarries
  ELSE IF speed = "opening" THEN offset - FlickCarries
  ELSE offset

LetsGoToClose(speed) ==
  IF snaps
    THEN \/ 4 * (Projected(speed) - Lowest) > Size - Lowest
         \/ speed = "closing" /\ Projected(speed) > Lowest
    ELSE 4 * offset >= Size \/ speed = "closing"

Nearest(projected) ==
  IF snaps /\ Far(projected, RestAt("half")) <= Far(projected, RestAt("full"))
    THEN "half" ELSE "full"

open ==
  /\ ~opened
  /\ opened' = TRUE
  /\ snap' = Default
  /\ offset' = RestAt(Default)
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, finger, from>>

appCloses ==
  /\ opened
  /\ opened' = FALSE
  /\ finger' = "up" /\ from' = 0
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, snap, offset>>

press ==
  /\ opened /\ finger = "up"
  /\ finger' = "held"
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, opened, snap, from, offset>>

pressHandle ==
  /\ opened /\ finger = "up"
  /\ finger' = "dragging" /\ from' = Rest
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, opened, snap, offset>>

pressOnAGestureOfItsOwn ==
  /\ opened /\ finger = "up"
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, opened, snap, finger, from, offset>>

AppMovesTo(point) ==
  /\ opened /\ point \in Points /\ point # snap
  /\ snap' = point
  /\ said' = "nothing"
  /\ offset' = IF finger = "dragging" THEN offset ELSE RestAt(point)
  /\ UNCHANGED <<setup, opened, finger, from>>

StartsADrag(travel) == travel > 0 \/ (Rest > 0 /\ travel < 0)

Move(travel) ==
  /\ finger # "up"
  /\ said' = "nothing"
  /\ IF finger = "dragging" \/ StartsADrag(travel)
       THEN finger' = "dragging" /\ from' = PulledFrom /\ offset' = Moved(travel)
       ELSE UNCHANGED <<finger, from, offset>>
  /\ UNCHANGED <<setup, opened, snap>>

moveAcross ==
  /\ finger = "held"
  /\ finger' = "up"
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, opened, snap, from, offset>>

CanFlick(speed) == speed = "closing" => (finger = "held" \/ offset > 0)

Release(speed) ==
  /\ finger # "up"
  /\ CanFlick(speed)
  /\ finger' = "up" /\ from' = 0
  /\ IF finger = "held"
       THEN said' = "nothing" /\ UNCHANGED <<opened, snap, offset>>
     ELSE IF LetsGoToClose(speed)
       THEN /\ said' = "close"
            /\ opened' = refuses
            /\ offset' = IF refuses THEN Rest ELSE offset
            /\ UNCHANGED snap
     ELSE LET next == Nearest(Projected(speed))
          IN /\ snap' = next
             /\ offset' = RestAt(next)
             /\ said' = IF next = snap THEN "nothing" ELSE next
             /\ UNCHANGED opened
  /\ UNCHANGED setup

GivesUp ==
  /\ finger # "up"
  /\ finger' = "up" /\ from' = 0
  /\ offset' = Rest
  /\ said' = "nothing"
  /\ UNCHANGED <<setup, opened, snap>>

browserTakesThePointer == GivesUp /\ TRUE
swipeIsTurnedOff == GivesUp /\ TRUE

move_m4 == Move(-4) /\ TRUE
move_0 == Move(0) /\ TRUE
move_1 == Move(1) /\ TRUE
move_4 == Move(4) /\ TRUE
release_still == Release("still") /\ TRUE
release_closing == Release("closing") /\ TRUE
release_opening == Release("opening") /\ TRUE

appMovesTo_half == AppMovesTo("half") /\ TRUE
appMovesTo_full == AppMovesTo("full") /\ TRUE

Next ==
  \/ open \/ appCloses \/ appMovesTo_half \/ appMovesTo_full
  \/ press \/ pressHandle \/ pressOnAGestureOfItsOwn
  \/ move_m4 \/ move_0 \/ move_1 \/ move_4 \/ moveAcross
  \/ release_still \/ release_closing \/ release_opening
  \/ browserTakesThePointer \/ swipeIsTurnedOff

Spec == Init /\ [][Next]_vars

releases == release_still \/ release_closing \/ release_opening

everyStateIsKnown ==
  /\ snap \in Points
  /\ finger \in {"up", "held", "dragging"}
  /\ offset \in 0..Size
  /\ said \in {"nothing", "close", "half", "full"}
  /\ finger # "dragging" => from = 0

aDrawerAtRestIsAtItsSnapPoint == (opened /\ finger # "dragging") => offset = Rest

aClosedDrawerHoldsNoFinger == ~opened => finger = "up"

aSnapPointToldIsTheOneItRestsAt == said \in {"half", "full"} => (snap = said /\ opened)

onlyAReleasedDragSpeaks ==
  [][said' # "nothing" => (finger = "dragging" /\ releases)]_vars

aDrawerThatTheAppKeepsOpenGoesBack ==
  [][(said' = "close" /\ refuses) => (opened' /\ offset' = Rest /\ snap' = snap)]_vars

aDrawerLeavesFromWhereItWasLetGo ==
  [][(opened /\ ~opened') => offset' = offset]_vars

aStillFingerClosesOnlyPastAQuarter ==
  LetsGoToClose("still") => 4 * (offset - Lowest) >= Size - Lowest

aGestureGivenUpAsksForNothing ==
  [][(browserTakesThePointer \/ moveAcross) => (said' = "nothing" /\ offset' = Rest)]_vars

everyOpeningStartsAtTheDefault == [][open => (snap' = Default /\ said' = "nothing")]_vars

anAppThatMovesADraggedDrawerLeavesItUnderTheFinger ==
  [][(finger = "dragging" /\ snap' # snap /\ finger' = "dragging") =>
     (offset' = offset /\ from' = from)]_vars

aPressAloneMovesNothing == [][(press \/ pressHandle) => offset' = offset]_vars
====
