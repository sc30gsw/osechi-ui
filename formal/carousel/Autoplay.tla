---- MODULE Autoplay ----
EXTENDS Integers

Count == 3

VARIABLES calm, interactionEnds, focusStops, lastEnds, on, playing, resumesAt, over, down, focus, index
settings == <<calm, interactionEnds, focusStops, lastEnds>>
vars == <<settings, on, playing, resumesAt, over, down, focus, index>>

Init ==
  /\ calm \in BOOLEAN
  /\ interactionEnds \in BOOLEAN
  /\ focusStops \in BOOLEAN
  /\ lastEnds \in BOOLEAN
  /\ on \in BOOLEAN
  /\ playing = (on /\ ~calm)
  /\ resumesAt = "never"
  /\ over = FALSE
  /\ down = FALSE
  /\ focus = "outside"
  /\ index = 0

Forward == IF index < Count - 1 THEN index + 1 ELSE index

StopFor(return) ==
  /\ playing' = FALSE
  /\ resumesAt' = IF ~playing THEN resumesAt ELSE IF interactionEnds THEN "never" ELSE return

ResumeAt(return) ==
  /\ playing' = (playing \/ resumesAt = return)
  /\ resumesAt' = IF resumesAt = return THEN "never" ELSE resumesAt

Ask(plays) ==
  /\ playing' = plays
  /\ resumesAt' = "never"

wait ==
  /\ index' = IF playing /\ ~over THEN (index + 1) % Count ELSE index
  /\ playing' = (playing /\ ~(lastEnds /\ ~over /\ index' = Count - 1))
  /\ UNCHANGED <<settings, on, resumesAt, over, down, focus>>

pointerEnters ==
  /\ ~over
  /\ over' = TRUE
  /\ UNCHANGED <<settings, on, playing, resumesAt, down, focus, index>>

pointerLeaves ==
  /\ over
  /\ ~down
  /\ over' = FALSE
  /\ UNCHANGED <<settings, on, playing, resumesAt, down, focus, index>>

pressSlide ==
  /\ over
  /\ ~down
  /\ down' = TRUE
  /\ StopFor("release")
  /\ UNCHANGED <<settings, on, over, focus, index>>

releaseSlide ==
  /\ down
  /\ down' = FALSE
  /\ ResumeAt("release")
  /\ UNCHANGED <<settings, on, over, focus, index>>

tabToControl ==
  /\ focus = "outside"
  /\ focus' = "control"
  /\ UNCHANGED <<settings, on, playing, resumesAt, over, down, index>>

tabToSlide ==
  /\ focus = "control"
  /\ focus' = "slide"
  /\ IF focusStops THEN StopFor("blur") ELSE UNCHANGED <<playing, resumesAt>>
  /\ UNCHANGED <<settings, on, over, down, index>>

tabOut ==
  /\ focus = "slide"
  /\ focus' = "outside"
  /\ ResumeAt("blur")
  /\ UNCHANGED <<settings, on, over, down, index>>

pressNext ==
  /\ ~down
  /\ index' = Forward
  /\ UNCHANGED <<settings, on, playing, resumesAt, over, down, focus>>

pressPlayControl ==
  /\ on
  /\ ~down
  /\ Ask(~playing)
  /\ UNCHANGED <<settings, on, over, down, focus, index>>

callPlay ==
  /\ IF on THEN Ask(TRUE) ELSE UNCHANGED <<playing, resumesAt>>
  /\ UNCHANGED <<settings, on, over, down, focus, index>>

callStop ==
  /\ Ask(FALSE)
  /\ UNCHANGED <<settings, on, over, down, focus, index>>

switchAutoplay ==
  /\ on' = ~on
  /\ Ask(on' /\ ~calm)
  /\ UNCHANGED <<settings, over, down, focus, index>>

Next ==
  \/ wait
  \/ pointerEnters \/ pointerLeaves
  \/ pressSlide \/ releaseSlide
  \/ tabToControl \/ tabToSlide \/ tabOut
  \/ pressNext \/ pressPlayControl
  \/ callPlay \/ callStop
  \/ switchAutoplay

Spec == Init /\ [][Next]_vars

whatPlaysHasAControlThatStopsIt == playing => on

onlyWhatStandsStillWaitsToResume ==
  resumesAt # "never" => (on /\ ~playing /\ ~interactionEnds)

slidesMoveByThemselvesOnlyWhilePlaying ==
  [][(wait /\ index' # index) => (playing /\ ~over)]_vars

theLastSlideLeadsToTheFirst ==
  [][(wait /\ playing /\ ~over /\ index = Count - 1) => index' = 0]_vars

theLastSlideStopsTheSlidesWhenAsked ==
  [][(wait /\ index' # index /\ index' = Count - 1) => (playing' = ~lastEnds)]_vars

aPressOnTheSlidesStopsThem ==
  [][pressSlide => ~playing']_vars

focusFromTheKeyboardStopsTheSlidesWhenAsked ==
  [][(tabToSlide /\ focusStops) => ~playing']_vars

aPressOfAControlLeavesTheSlidesMoving ==
  [][pressNext => (playing' = playing)]_vars

whatTheUserOrTheAppStoppedStaysStopped ==
  [][(~playing /\ resumesAt = "never" /\ playing') => (pressPlayControl \/ callPlay \/ switchAutoplay)]_vars

withReducedMotionOnlyARequestStartsTheSlides ==
  [][(calm /\ ~playing /\ resumesAt = "never" /\ playing') => (pressPlayControl \/ callPlay)]_vars
====
