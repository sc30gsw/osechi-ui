---- MODULE CropperGesture ----
EXTENDS Integers

Mouse == 1
Fingers == {2, 3}
Pointers == Fingers \cup {Mouse}
Free == 0
Motions == {"image", "window", "corner", "zoom"}

VARIABLES resizable, kind, first, second, firstMoves, secondMoves, still, does
held == <<kind, first, second, firstMoves, secondMoves, still>>
vars == <<resizable, held, does>>

Init ==
  /\ resizable \in BOOLEAN
  /\ kind = "none"
  /\ first = Free
  /\ second = Free
  /\ firstMoves = "none"
  /\ secondMoves = "none"
  /\ still = FALSE
  /\ does = "nothing"

Drop ==
  /\ kind' = "none"
  /\ first' = Free
  /\ second' = Free
  /\ firstMoves' = "none"
  /\ secondMoves' = "none"
  /\ still' = FALSE

Grips == IF resizable THEN {"image", "window", "corner"} ELSE {"image"}

Moves(grip) == IF grip = "image" THEN "image" ELSE "window"

Press(p) ==
  /\ UNCHANGED resizable
  /\ does' = "nothing"
  /\ \E grip \in Grips :
       IF kind = "none"
         THEN /\ kind' = (IF grip = "corner" THEN "resize" ELSE "drag")
              /\ first' = p
              /\ firstMoves' = (IF grip = "corner" THEN "none" ELSE Moves(grip))
              /\ still' = (grip # "corner")
              /\ UNCHANGED <<second, secondMoves>>
         ELSE IF kind = "drag" /\ {p, first} = Fingers
           THEN /\ kind' = "pinch"
                /\ second' = p
                /\ secondMoves' = Moves(grip)
                /\ still' = FALSE
                /\ UNCHANGED <<first, firstMoves>>
           ELSE UNCHANGED held

Holds(p) == p \in {first, second}

Motion ==
  CASE kind = "resize" -> "corner"
    [] kind = "pinch" -> "zoom"
    [] OTHER -> firstMoves

Travel(p, far) ==
  /\ UNCHANGED <<resizable, kind, first, second, firstMoves, secondMoves>>
  /\ does' = (IF Holds(p) THEN Motion ELSE "nothing")
  /\ still' = (still /\ ~(far /\ Holds(p)))

Lift(p, taps) ==
  /\ UNCHANGED resizable
  /\ does' = (IF taps /\ still /\ Holds(p) THEN "tap" ELSE "nothing")
  /\ IF ~Holds(p)
       THEN UNCHANGED held
       ELSE IF kind = "pinch"
         THEN /\ kind' = "drag"
              /\ first' = (IF p = first THEN second ELSE first)
              /\ firstMoves' = (IF p = first THEN secondMoves ELSE firstMoves)
              /\ second' = Free
              /\ secondMoves' = "none"
              /\ still' = FALSE
         ELSE Drop

press_1 == Press(1) /\ TRUE
press_2 == Press(2) /\ TRUE
press_3 == Press(3) /\ TRUE
nudge_1 == Travel(1, FALSE) /\ TRUE
nudge_2 == Travel(2, FALSE) /\ TRUE
nudge_3 == Travel(3, FALSE) /\ TRUE
pull_1 == Travel(1, TRUE) /\ TRUE
pull_2 == Travel(2, TRUE) /\ TRUE
pull_3 == Travel(3, TRUE) /\ TRUE
release_1 == Lift(1, TRUE) /\ TRUE
release_2 == Lift(2, TRUE) /\ TRUE
release_3 == Lift(3, TRUE) /\ TRUE
cancel_1 == Lift(1, FALSE) /\ TRUE
cancel_2 == Lift(2, FALSE) /\ TRUE
cancel_3 == Lift(3, FALSE) /\ TRUE
drop == UNCHANGED resizable /\ Drop /\ does' = "nothing"

Next ==
  \/ press_1
  \/ press_2
  \/ press_3
  \/ nudge_1
  \/ nudge_2
  \/ nudge_3
  \/ pull_1
  \/ pull_2
  \/ pull_3
  \/ release_1
  \/ release_2
  \/ release_3
  \/ cancel_1
  \/ cancel_2
  \/ cancel_3
  \/ drop

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ resizable \in BOOLEAN
  /\ kind \in {"none", "drag", "resize", "pinch"}
  /\ first \in Pointers \cup {Free}
  /\ second \in Fingers \cup {Free}
  /\ firstMoves \in {"none", "image", "window"}
  /\ secondMoves \in {"none", "image", "window"}
  /\ still \in BOOLEAN
  /\ does \in Motions \cup {"nothing", "tap"}

aPinchIsTwoFingers ==
  (kind = "pinch") <=> (second # Free)

aPinchHoldsBothFingers ==
  kind = "pinch" => {first, second} = Fingers

aPinchIsNoTap == kind = "pinch" => ~still

aFixedWindowStays ==
  ~resizable => /\ does \notin {"window", "corner"}
                /\ kind # "resize"
                /\ "window" \notin {firstMoves, secondMoves}

aStrayPointerChangesNothing ==
  [][\A p \in Pointers :
       (kind # "none" /\ ~Holds(p) /\ (Travel(p, TRUE) \/ Lift(p, TRUE)))
         => UNCHANGED held /\ does' = "nothing"]_vars

aResizeIsItsPointersAlone ==
  [][(kind = "resize" /\ kind' # "resize") => kind' = "none"]_vars

aTapIsAPressThatStayed ==
  [][does' = "tap" => (kind = "drag" /\ still /\ kind' = "none")]_vars

aPressThatTravelledIsNeverStillAgain ==
  [][(kind # "none" /\ ~still) => ~still']_vars
====
