---- MODULE Combobox ----
EXTENDS Integers, FiniteSets

Most == 3
None == -1
Places == 0..(Most - 1)
Requests == {"nothing", "selected", "active", "activeOutrun"}

VARIABLES target, loop, total, disabled, active, opened, index, mark, waiting, clicked
setup == <<target, loop, total, disabled, active>>
vars == <<target, loop, total, disabled, active, opened, index, mark, waiting, clicked>>

Smallest(places) == CHOOSE place \in places : \A other \in places : place <= other
Largest(places) == CHOOSE place \in places : \A other \in places : place >= other

Listed == {place \in Places : place < total}
On == Listed \ disabled
After(from) == {place \in On : place > from}
Before(from) == {place \in On : place < from}

Following(from) ==
  IF After(from) # {} THEN Smallest(After(from))
  ELSE IF loop /\ On # {} THEN Smallest(On) ELSE from
Previous(from) ==
  IF Before(from) # {} THEN Largest(Before(from))
  ELSE IF loop /\ On # {} THEN Largest(On) ELSE from
First == IF On = {} THEN None ELSE Smallest(On)
Last == IF On = {} THEN None ELSE Largest(On)
ActiveOrFirst == IF active = None THEN 0 ELSE active

Wrapped(place) ==
  CASE total = 0 -> None
    [] total # 0 /\ place >= total -> 0
    [] total # 0 /\ place < 0 -> total - 1
    [] OTHER -> place

Named == IF opened THEN mark ELSE None

Init ==
  /\ target \in {"input", "button"}
  /\ loop \in BOOLEAN
  /\ total \in {0, Most}
  /\ disabled \in SUBSET Listed
  /\ active \in {None} \cup {place \in Listed : place = Most - 1}
  /\ opened = FALSE
  /\ index = None
  /\ mark = None
  /\ waiting = "nothing"
  /\ clicked = None

Marks(place) == Wrapped(place) \in On
MarkAfter(place) == IF Marks(place) THEN Wrapped(place) ELSE mark
WaitingAfter(place) == IF Marks(place) /\ waiting = "active" THEN "activeOutrun" ELSE waiting

Select(place) == index' = Wrapped(place) /\ mark' = MarkAfter(place)

ArrowFromClosed ==
  /\ ~opened
  /\ opened' = TRUE
  /\ Select(ActiveOrFirst)
  /\ waiting' = "selected"

ArrowTo(place) ==
  /\ opened
  /\ Select(place)
  /\ waiting' = WaitingAfter(place)
  /\ UNCHANGED opened

arrowDown == (ArrowFromClosed \/ ArrowTo(Following(index))) /\ clicked' = None /\ UNCHANGED setup
arrowUp == (ArrowFromClosed \/ ArrowTo(Previous(index))) /\ clicked' = None /\ UNCHANGED setup

ToAnEnd(place) ==
  /\ IF opened /\ target = "button" THEN ArrowTo(place)
     ELSE UNCHANGED <<opened, index, mark, waiting>>
  /\ clicked' = None
  /\ UNCHANGED setup

home == ToAnEnd(First) /\ TRUE
end == ToAnEnd(Last) /\ TRUE

Opens(value) ==
  /\ opened' = value
  /\ clicked' = None
  /\ UNCHANGED <<setup, index, mark, waiting>>

enter ==
  \/ /\ opened /\ index # None
     /\ clicked' = IF index \in On THEN index ELSE None
     /\ UNCHANGED <<setup, opened, index, mark, waiting>>
  \/ /\ ~(opened /\ index # None)
     /\ Opens(opened \/ target = "button")

space == Opens(IF target = "button" THEN ~opened ELSE opened) /\ TRUE
escape == Opens(FALSE) /\ TRUE
appToggles == Opens(~opened) /\ TRUE

ByTheApp == clicked' = None /\ UNCHANGED <<setup, opened>>

selectFirst == Select(First) /\ waiting' = WaitingAfter(First) /\ ByTheApp
selectLast == Select(Last) /\ waiting' = WaitingAfter(Last) /\ ByTheApp
reset == index' = None /\ mark' = None /\ UNCHANGED waiting /\ ByTheApp
askForSelected == waiting' = "selected" /\ UNCHANGED <<index, mark>> /\ ByTheApp
askForActive == waiting' = "active" /\ UNCHANGED <<index, mark>> /\ ByTheApp

IndexOnceSettled ==
  CASE waiting = "selected" -> mark
    [] waiting = "active" -> active
    [] waiting = "activeOutrun" -> IF mark = None THEN active ELSE mark

settle ==
  /\ waiting # "nothing"
  /\ index' = IndexOnceSettled
  /\ waiting' = "nothing"
  /\ UNCHANGED mark
  /\ ByTheApp

arrow == arrowDown \/ arrowUp

Next ==
  \/ arrowDown \/ arrowUp \/ home \/ end \/ enter \/ space \/ escape \/ appToggles
  \/ selectFirst \/ selectLast \/ reset \/ askForSelected \/ askForActive \/ settle

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ opened \in BOOLEAN
  /\ {index, mark, clicked} \subseteq Places \cup {None}
  /\ waiting \in Requests

theSelectedOptionIsEnabled == mark # None => mark \in On

onlyAnOpenTargetNamesAnOption == Named # None => (opened /\ Named \in On)

downAndUpUndoEachOtherInALoop ==
  loop => \A place \in On : Previous(Following(place)) = place

aLoopingArrowSelectsAnEnabledOption ==
  [][(arrow /\ opened /\ loop /\ On # {}) => (index' = mark' /\ mark' \in On)]_vars

anArrowOnAnEnabledOptionNamesIt ==
  [][(arrow /\ index' \in On) => Named' = index']_vars

homeAndEndSelectTheEndsOfAnOpenButton ==
  [][(target = "button" /\ opened /\ On # {}) =>
       ((home => mark' = Smallest(On)) /\ (end => mark' = Largest(On)))]_vars

withoutALoopAnArrowStaysAtTheEnd ==
  [][(~loop /\ opened /\ index = mark /\ mark # None
       /\ ((arrowDown /\ After(mark) = {}) \/ (arrowUp /\ Before(mark) = {})))
     => mark' = mark]_vars

onlyEnterOnAnOpenListClicks == [][clicked' # None => (enter /\ opened)]_vars

aFieldKeepsItsEnterAndItsSpaceWhileClosed ==
  [][(target = "input" /\ ~opened /\ (enter \/ space \/ home \/ end)) => UNCHANGED vars]_vars

afterALookForTheSelectedTheIndexIsItsPlace ==
  [][(settle /\ waiting = "selected") => index' = mark']_vars

aNewerSelectionOutrunsTheActiveOption ==
  [][(settle /\ waiting = "activeOutrun" /\ mark # None) => index' = mark]_vars
====
