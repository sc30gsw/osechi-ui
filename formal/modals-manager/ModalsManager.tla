---- MODULE ModalsManager ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT Null

Modals == 0..2
All == 3

VARIABLES modals, shown, running, called
vars == <<modals, shown, running, called>>

Listed(list) == {list[at] : at \in DOMAIN list}

Top(list) == list[Len(list)]

Reversed(list) == [at \in DOMAIN list |-> list[Len(list) + 1 - at]]

Without(list, close) ==
  IF close = All THEN <<>> ELSE SelectSeq(list, LAMBDA each : each # close)

ShownAfter(list) == IF list = <<>> THEN shown ELSE Top(list)

CalledBy(close) ==
  IF close = All THEN Reversed(modals) ELSE SelectSeq(modals, LAMBDA each : each = close)

Init ==
  /\ modals = <<>>
  /\ shown = Null
  /\ running = Null
  /\ called = <<>>

Become(list) ==
  /\ modals' = list
  /\ shown' = ShownAfter(list)

Open(modal) ==
  /\ Become(IF modal \in Listed(modals) THEN modals ELSE Append(modals, modal))
  /\ called' = <<>>
  /\ UNCHANGED running

Ask(close) ==
  \/ /\ running # Null
     /\ Become(Without(modals, close))
     /\ called' = <<>>
     /\ UNCHANGED running
  \/ /\ running = Null
     /\ called' = CalledBy(close)
     /\ running' = IF CalledBy(close) = <<>> THEN Null ELSE close
     /\ UNCHANGED <<modals, shown>>

Finish ==
  /\ running # Null
  /\ Become(Without(modals, running))
  /\ running' = Null
  /\ called' = <<>>

Fail ==
  /\ running # Null
  /\ running' = Null
  /\ called' = <<>>
  /\ UNCHANGED <<modals, shown>>

open_0 == Open(0) /\ TRUE
open_1 == Open(1) /\ TRUE
open_2 == Open(2) /\ TRUE
close_0 == Ask(0) /\ TRUE
close_1 == Ask(1) /\ TRUE
close_2 == Ask(2) /\ TRUE
closeAll == Ask(All) /\ TRUE
finish == Finish /\ TRUE
fail == Fail /\ TRUE

Next ==
  \/ open_0 \/ open_1 \/ open_2
  \/ close_0 \/ close_1 \/ close_2
  \/ closeAll \/ finish \/ fail

Spec == Init /\ [][Next]_vars

eachModalIsListedOnce == Len(modals) = Cardinality(Listed(modals)) /\ Listed(modals) \subseteq Modals

theShownModalIsTheTop == modals # <<>> => shown = Top(modals)

onlyOpenModalsAreCalled == Listed(called) \subseteq Listed(modals)

aModalOpenAgainKeepsItsPlace ==
  [][\A modal \in Modals : (Open(modal) /\ modal \in Listed(modals)) => modals' = modals]_vars

theLastModalStaysShown == [][modals' = <<>> => shown' = shown]_vars

aHandlerStartsNoOtherHandler == [][running # Null => called' = <<>>]_vars

aCallComesBeforeItsClose == [][running = Null => Listed(modals) \subseteq Listed(modals')]_vars

aFinishedCloseTakesOutWhatItNamed ==
  [][Finish => IF running = All THEN modals' = <<>> ELSE running \notin Listed(modals')]_vars

aHandlerThatThrowsLeavesTheModalsOpen == [][Fail => modals' = modals /\ running' = Null]_vars
====
