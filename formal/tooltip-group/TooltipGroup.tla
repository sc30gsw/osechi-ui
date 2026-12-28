---- MODULE TooltipGroup ----

Members == {"first", "second", "third"}
None == "none"

VARIABLES opened, waits, over, current, warm, openDelays, closeDelays

settings == <<openDelays, closeDelays>>
vars == <<opened, waits, over, current, warm, settings>>

Init ==
  /\ opened = [m \in Members |-> FALSE]
  /\ waits = [m \in Members |-> "nothing"]
  /\ over = None
  /\ current = None
  /\ warm = FALSE
  /\ openDelays \in BOOLEAN
  /\ closeDelays \in BOOLEAN

Shows(m) ==
  /\ opened' = [n \in Members |-> n = m]
  /\ waits' = [n \in Members |-> "nothing"]
  /\ current' = m
  /\ warm' = TRUE

Hides(m) ==
  /\ opened' = [opened EXCEPT ![m] = FALSE]
  /\ waits' = [waits EXCEPT ![m] = "nothing"]
  /\ IF current = m
       THEN current' = None /\ warm' = TRUE
       ELSE UNCHANGED <<current, warm>>

WaitsFor(m, change) ==
  /\ waits' = [waits EXCEPT ![m] = change]
  /\ UNCHANGED <<opened, current, warm>>

PointerEnters(m) ==
  /\ over = None
  /\ over' = m
  /\ IF ~opened[m] /\ openDelays /\ ~warm THEN WaitsFor(m, "open") ELSE Shows(m)
  /\ UNCHANGED settings

PointerLeaves(m) ==
  /\ over = m
  /\ over' = None
  /\ IF opened[m] /\ closeDelays THEN WaitsFor(m, "close") ELSE Hides(m)
  /\ UNCHANGED settings

FocusShows(m) ==
  /\ Shows(m)
  /\ UNCHANGED <<over, settings>>

Escape(m) ==
  /\ opened[m]
  /\ Hides(m)
  /\ UNCHANGED <<over, settings>>

DelayEnds(m) ==
  /\ waits[m] # "nothing"
  /\ IF waits[m] = "open" THEN Shows(m) ELSE Hides(m)
  /\ UNCHANGED <<over, settings>>

groupRests ==
  /\ warm
  /\ current = None
  /\ warm' = FALSE
  /\ UNCHANGED <<opened, waits, over, current, settings>>

pointerEnters_first == PointerEnters("first") /\ TRUE
pointerEnters_second == PointerEnters("second") /\ TRUE
pointerEnters_third == PointerEnters("third") /\ TRUE
pointerLeaves_first == PointerLeaves("first") /\ TRUE
pointerLeaves_second == PointerLeaves("second") /\ TRUE
pointerLeaves_third == PointerLeaves("third") /\ TRUE
focusShows_first == FocusShows("first") /\ TRUE
focusShows_second == FocusShows("second") /\ TRUE
focusShows_third == FocusShows("third") /\ TRUE
escape_first == Escape("first") /\ TRUE
escape_second == Escape("second") /\ TRUE
escape_third == Escape("third") /\ TRUE
delayEnds_first == DelayEnds("first") /\ TRUE
delayEnds_second == DelayEnds("second") /\ TRUE
delayEnds_third == DelayEnds("third") /\ TRUE

Next ==
  \/ pointerEnters_first \/ pointerEnters_second \/ pointerEnters_third
  \/ pointerLeaves_first \/ pointerLeaves_second \/ pointerLeaves_third
  \/ focusShows_first \/ focusShows_second \/ focusShows_third
  \/ escape_first \/ escape_second \/ escape_third
  \/ delayEnds_first \/ delayEnds_second \/ delayEnds_third
  \/ groupRests

Spec == Init /\ [][Next]_vars /\ WF_vars(groupRests)

theStateIsTyped ==
  /\ opened \in [Members -> BOOLEAN]
  /\ waits \in [Members -> {"nothing", "open", "close"}]
  /\ {over, current} \subseteq Members \cup {None}
  /\ {warm, openDelays, closeDelays} \subseteq BOOLEAN

atMostOneIsOpen == \A m, n \in Members: opened[m] /\ opened[n] => m = n

theGroupKnowsWhatIsOpen == \A m \in Members: opened[m] <=> current = m

itIsWarmWhileOneIsOpen == current # None => warm

aWarmGroupOpensAtOnce ==
  [][\A m \in Members: (PointerEnters(m) /\ warm) => opened'[m]]_vars

aColdGroupWaits ==
  [][\A m \in Members: (PointerEnters(m) /\ ~warm /\ openDelays) => ~opened'[m]]_vars

aMemberThatWaitsToOpenIsUnderThePointer ==
  \A m \in Members: waits[m] = "open" => over = m

aMemberWaitsToOpenOnlyWhileNoneIsOpen ==
  \A m \in Members: waits[m] = "open" => current = None

theGroupCools == (warm /\ current = None) ~> (~warm \/ current # None)
====
