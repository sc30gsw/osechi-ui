---- MODULE Autoplay ----
EXTENDS Integers

Count == 3

VARIABLES calm, on, playing, over, inside, index
vars == <<calm, on, playing, over, inside, index>>

Init ==
  /\ calm \in BOOLEAN
  /\ on \in BOOLEAN
  /\ playing = (on /\ ~calm)
  /\ over = FALSE
  /\ inside = FALSE
  /\ index = 0

Forward == IF index < Count - 1 THEN index + 1 ELSE index

wait ==
  /\ index' = IF playing /\ ~over THEN (index + 1) % Count ELSE index
  /\ UNCHANGED <<calm, on, playing, over, inside>>

pointerEnters ==
  /\ ~over
  /\ over' = TRUE
  /\ UNCHANGED <<calm, on, playing, inside, index>>

pointerLeaves ==
  /\ over
  /\ over' = FALSE
  /\ UNCHANGED <<calm, on, playing, inside, index>>

tabIn ==
  /\ ~inside
  /\ inside' = TRUE
  /\ playing' = FALSE
  /\ UNCHANGED <<calm, on, over, index>>

tabOut ==
  /\ inside
  /\ inside' = FALSE
  /\ UNCHANGED <<calm, on, playing, over, index>>

pressNext ==
  /\ index' = Forward
  /\ playing' = FALSE
  /\ UNCHANGED <<calm, on, over, inside>>

pressPlayControl ==
  /\ on
  /\ playing' = ~playing
  /\ UNCHANGED <<calm, on, over, inside, index>>

callNext ==
  /\ index' = Forward
  /\ UNCHANGED <<calm, on, playing, over, inside>>

callPlay ==
  /\ playing' = on
  /\ UNCHANGED <<calm, on, over, inside, index>>

callStop ==
  /\ playing' = FALSE
  /\ UNCHANGED <<calm, on, over, inside, index>>

switchAutoplay ==
  /\ on' = ~on
  /\ playing' = (on' /\ ~calm)
  /\ UNCHANGED <<calm, over, inside, index>>

Next ==
  \/ wait
  \/ pointerEnters \/ pointerLeaves
  \/ tabIn \/ tabOut
  \/ pressNext \/ pressPlayControl
  \/ callNext \/ callPlay \/ callStop
  \/ switchAutoplay

Spec == Init /\ [][Next]_vars

whatPlaysHasAControlThatStopsIt == playing => on

slidesMoveByThemselvesOnlyWhilePlaying ==
  [][(wait /\ index' # index) => (playing /\ ~over)]_vars

theLastSlideLeadsToTheFirst ==
  [][(wait /\ playing /\ ~over /\ index = Count - 1) => index' = 0]_vars

aPressAndFocusFromTheKeyboardStopTheSlides ==
  [][(pressNext \/ tabIn) => ~playing']_vars

withReducedMotionOnlyARequestStartsTheSlides ==
  [][(calm /\ ~playing /\ playing') => (pressPlayControl \/ callPlay)]_vars
====
