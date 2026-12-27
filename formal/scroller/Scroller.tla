---- MODULE Scroller ----

Drags == {"none", "near", "far"}
Clicks == {"none", "reaches", "swallowed"}

VARIABLES draggable, drag, swallowing, click
vars == <<draggable, drag, swallowing, click>>

Init ==
  /\ draggable \in BOOLEAN
  /\ drag = "none"
  /\ swallowing = FALSE
  /\ click = "none"

press ==
  /\ drag' = IF draggable THEN "near" ELSE drag
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED draggable

pressOther ==
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<draggable, drag>>

pressKey ==
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<draggable, drag>>

moveNear ==
  /\ click' = "none"
  /\ UNCHANGED <<draggable, drag, swallowing>>

moveFar ==
  /\ drag' = IF drag = "none" THEN "none" ELSE "far"
  /\ click' = "none"
  /\ UNCHANGED <<draggable, swallowing>>

leave ==
  /\ click' = "none"
  /\ UNCHANGED <<draggable, drag, swallowing>>

release ==
  /\ drag' = "none"
  /\ swallowing' = (swallowing \/ drag = "far")
  /\ click' = "none"
  /\ UNCHANGED draggable

releaseOther ==
  /\ click' = "none"
  /\ UNCHANGED <<draggable, drag, swallowing>>

Drop ==
  /\ drag # "none"
  /\ drag' = "none"
  /\ click' = "none"
  /\ UNCHANGED <<draggable, swallowing>>

moveWithNoButton == Drop /\ TRUE
browserDrags == Drop /\ TRUE
windowLosesFocus == Drop /\ TRUE

releaseTaskEnds ==
  /\ swallowing
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<draggable, drag>>

clickArrives ==
  /\ click' = IF swallowing THEN "swallowed" ELSE "reaches"
  /\ UNCHANGED <<draggable, drag, swallowing>>

switchDraggable ==
  /\ draggable' = ~draggable
  /\ click' = "none"
  /\ UNCHANGED <<drag, swallowing>>

Next ==
  \/ press
  \/ pressOther
  \/ pressKey
  \/ moveNear
  \/ moveFar
  \/ leave
  \/ release
  \/ releaseOther
  \/ moveWithNoButton
  \/ browserDrags
  \/ windowLosesFocus
  \/ releaseTaskEnds
  \/ clickArrives
  \/ switchDraggable

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ draggable \in BOOLEAN
  /\ drag \in Drags
  /\ swallowing \in BOOLEAN
  /\ click \in Clicks

aDragStartsAtAPressWhileDraggable ==
  [][(drag = "none" /\ drag' # "none") => (draggable /\ press)]_vars

aDragEndsAtTheReleaseOrADrop ==
  [][(drag # "none" /\ drag' = "none") =>
       (release \/ moveWithNoButton \/ browserDrags \/ windowLosesFocus)]_vars

onlyTheReleaseOfAFarDragArmsTheSwallow ==
  [][(~swallowing /\ swallowing') => (drag = "far" /\ release)]_vars

onlyAnArmedSwallowTakesAClick == [][click' = "swallowed" => swallowing]_vars

theSwallowEndsWithTheTaskOfTheReleaseOrTheNextPress ==
  [][(swallowing /\ ~swallowing') =>
       (releaseTaskEnds \/ press \/ pressOther \/ pressKey)]_vars

aClickAfterAPressReaches ==
  [][(press \/ pressOther \/ pressKey) => ~swallowing']_vars
====
