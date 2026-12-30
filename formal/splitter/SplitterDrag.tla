---- MODULE SplitterDrag ----
EXTENDS Integers

Pointers == {1, 2}
Free == 0
Places == {0, 1}

VARIABLES holder, from, resizing, waits, at, last, shown, starts, ends
vars == <<holder, from, resizing, waits, at, last, shown, starts, ends>>

Init ==
  /\ holder = Free
  /\ from = 0
  /\ resizing = FALSE
  /\ waits = FALSE
  /\ at = [p \in Pointers |-> 0]
  /\ last = 0
  /\ shown = 0
  /\ starts = FALSE
  /\ ends = FALSE

Quiet == starts' = FALSE /\ ends' = FALSE

Stays == UNCHANGED <<holder, from, resizing, waits, last, shown>> /\ Quiet

LetsGo ==
  /\ holder' = Free
  /\ from' = 0
  /\ resizing' = FALSE
  /\ waits' = FALSE
  /\ last' = 0

Press(p) ==
  /\ UNCHANGED at
  /\ IF holder \in {Free, p}
       THEN /\ holder' = p
            /\ from' = at[p]
            /\ resizing' = FALSE
            /\ waits' = FALSE
            /\ last' = at[p]
            /\ starts' = FALSE
            /\ ends' = resizing
            /\ UNCHANGED shown
       ELSE Stays

Move(p) ==
  /\ at' = [at EXCEPT ![p] = 1 - @]
  /\ IF holder = p
       THEN /\ waits' = TRUE
            /\ last' = at'[p]
            /\ UNCHANGED <<holder, from, resizing, shown>>
            /\ Quiet
       ELSE Stays

ResizesTo(place) == resizing \/ place # from

ShowIfResizing(place) ==
  /\ shown' = (IF ResizesTo(place) THEN place ELSE shown)
  /\ starts' = (ResizesTo(place) /\ ~resizing)

frame ==
  /\ waits
  /\ waits' = FALSE
  /\ resizing' = ResizesTo(last)
  /\ ShowIfResizing(last)
  /\ ends' = FALSE
  /\ UNCHANGED <<holder, from, at, last>>

Release(p) ==
  /\ UNCHANGED at
  /\ IF holder = p
       THEN LetsGo /\ ShowIfResizing(at[p]) /\ ends' = ResizesTo(at[p])
       ELSE Stays

EndsWhereItIs == LetsGo /\ UNCHANGED shown /\ starts' = FALSE /\ ends' = resizing

Cancel(p) ==
  /\ UNCHANGED at
  /\ IF holder = p THEN EndsWhereItIs ELSE Stays

letGo ==
  /\ UNCHANGED at
  /\ IF holder # Free THEN EndsWhereItIs ELSE Stays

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
  /\ at \in [Pointers -> Places]
  /\ {from, last, shown} \subseteq Places
  /\ {resizing, waits, starts, ends} \subseteq BOOLEAN

nothingGoesOnWithNoHolder == holder = Free => ~waits /\ ~resizing

aResizeStartsOnce == [][starts' => ~resizing]_vars

everyResizeThatStartsIsTold ==
  [][(~resizing /\ resizing') => starts']_vars

everyResizeThatStopsIsTold ==
  [][((resizing \/ starts') /\ ~resizing') => ends']_vars

onlyAResizeEnds == [][ends' => (resizing \/ starts')]_vars

thePanesMoveOnlyInAResize ==
  [][shown' # shown => (resizing \/ starts')]_vars

aPressThatIsLetGoWhereItWasTellsNothing ==
  [][\A p \in Pointers :
       (holder = p /\ ~resizing /\ at[p] = from /\ Release(p))
         => (~starts' /\ ~ends' /\ shown' = shown)]_vars

aStrayPointerChangesNothing ==
  [][\A p \in Pointers :
       (holder \notin {Free, p} /\ (Press(p) \/ Move(p) \/ Release(p) \/ Cancel(p)))
         => UNCHANGED <<holder, from, resizing, waits, last, shown>>]_vars
====
