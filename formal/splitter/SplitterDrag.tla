---- MODULE SplitterDrag ----
EXTENDS Integers

Pointers == {1, 2}
Free == 0
Places == {0, 1}

VARIABLES holder, moved, at, last, shown, ends, starts
vars == <<holder, moved, at, last, shown, ends, starts>>

Init ==
  /\ holder = Free
  /\ moved = FALSE
  /\ at = [p \in Pointers |-> 0]
  /\ last = 0
  /\ shown = 0
  /\ ends = FALSE
  /\ starts = FALSE

Quiet == ends' = FALSE /\ starts' = FALSE

End ==
  /\ holder' = Free
  /\ moved' = FALSE
  /\ last' = 0
  /\ ends' = TRUE
  /\ starts' = FALSE

Press(p) ==
  /\ UNCHANGED at
  /\ UNCHANGED shown
  /\ IF holder \in {Free, p}
       THEN /\ holder' = p
            /\ moved' = FALSE
            /\ last' = 0
            /\ ends' = (holder = p)
            /\ starts' = TRUE
       ELSE UNCHANGED <<holder, moved, last>> /\ Quiet

Move(p) ==
  /\ at' = [at EXCEPT ![p] = 1 - @]
  /\ UNCHANGED <<holder, shown>>
  /\ Quiet
  /\ IF holder = p
       THEN moved' = TRUE /\ last' = at'[p]
       ELSE UNCHANGED <<moved, last>>

frame ==
  /\ moved
  /\ moved' = FALSE
  /\ shown' = last
  /\ UNCHANGED <<holder, at, last>>
  /\ Quiet

Release(p) ==
  /\ UNCHANGED at
  /\ IF holder = p
       THEN End /\ shown' = at[p]
       ELSE UNCHANGED <<holder, moved, last, shown>> /\ Quiet

Cancel(p) ==
  /\ UNCHANGED at
  /\ IF holder = p
       THEN End /\ shown' = (IF moved THEN last ELSE shown)
       ELSE UNCHANGED <<holder, moved, last, shown>> /\ Quiet

letGo ==
  /\ UNCHANGED <<at, shown>>
  /\ IF holder # Free
       THEN End
       ELSE UNCHANGED <<holder, moved, last>> /\ Quiet

press_1 == Press(1) /\ TRUE
press_2 == Press(2) /\ TRUE
move_1 == Move(1) /\ TRUE
move_2 == Move(2) /\ TRUE
release_1 == Release(1) /\ TRUE
release_2 == Release(2) /\ TRUE
cancel_1 == Cancel(1) /\ TRUE
cancel_2 == Cancel(2) /\ TRUE

Next ==
  \/ press_1
  \/ press_2
  \/ move_1
  \/ move_2
  \/ frame
  \/ release_1
  \/ release_2
  \/ cancel_1
  \/ cancel_2
  \/ letGo

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ holder \in Pointers \cup {Free}
  /\ moved \in BOOLEAN
  /\ at \in [Pointers -> Places]
  /\ last \in Places
  /\ shown \in Places
  /\ ends \in BOOLEAN
  /\ starts \in BOOLEAN

nothingWaitsWithNoDrag == holder = Free => ~moved

aDragStartsOnlyWithNoneGoingOn ==
  [][starts' => (holder = Free \/ ends')]_vars

everyDragThatEndsIsReported ==
  [][(holder # Free /\ holder' = Free) => ends']_vars

onlyADragThatWasGoingOnEnds ==
  [][ends' => holder # Free]_vars

onlyTheHolderResizes ==
  [][shown' # shown => holder # Free]_vars

aStrayPointerChangesNothing ==
  [][\A p \in Pointers :
       (holder \notin {Free, p} /\ (Press(p) \/ Move(p) \/ Release(p) \/ Cancel(p)))
         => UNCHANGED <<holder, moved, last, shown>>]_vars
====
