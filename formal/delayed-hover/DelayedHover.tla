---- MODULE DelayedHover ----

Requests == {"open", "close"}
None == "none"
Maybe == Requests \cup {None}

VARIABLES openDelays, closeDelays, waiting, last, told, called, live
vars == <<openDelays, closeDelays, waiting, last, told, called, live>>

Init ==
  /\ openDelays \in BOOLEAN
  /\ closeDelays \in BOOLEAN
  /\ waiting = None
  /\ last = None
  /\ told = None
  /\ called = None
  /\ live = TRUE

Delays(request) == IF request = "open" THEN openDelays ELSE closeDelays

Call(request) ==
  /\ called' = request
  /\ told' = request

Ask(request) ==
  /\ live
  /\ last' = request
  /\ IF Delays(request)
     THEN waiting' = request /\ called' = None /\ told' = told
     ELSE waiting' = None /\ Call(request)
  /\ UNCHANGED <<openDelays, closeDelays, live>>

AskOnceItLeft ==
  /\ ~live
  /\ UNCHANGED vars

askOpen == (Ask("open") \/ AskOnceItLeft) /\ TRUE
askClose == (Ask("close") \/ AskOnceItLeft) /\ TRUE

delayEnds ==
  /\ live
  /\ waiting # None
  /\ waiting' = None
  /\ Call(waiting)
  /\ UNCHANGED <<openDelays, closeDelays, last, live>>

switchOpenDelay ==
  /\ live
  /\ openDelays' = ~openDelays
  /\ called' = None
  /\ UNCHANGED <<closeDelays, waiting, last, told, live>>

switchCloseDelay ==
  /\ live
  /\ closeDelays' = ~closeDelays
  /\ called' = None
  /\ UNCHANGED <<openDelays, waiting, last, told, live>>

leave ==
  /\ live
  /\ live' = FALSE
  /\ waiting' = None
  /\ called' = None
  /\ UNCHANGED <<openDelays, closeDelays, last, told>>

Next == askOpen \/ askClose \/ delayEnds \/ switchOpenDelay \/ switchCloseDelay \/ leave

Spec == Init /\ [][Next]_vars /\ WF_vars(delayEnds)

everyStateIsKnown ==
  /\ {openDelays, closeDelays, live} \subseteq BOOLEAN
  /\ {waiting, last, told, called} \subseteq Maybe

onlyTheLastAskedWaits == waiting # None => waiting = last

onceNothingWaitsTheLastAskedHasRun == (live /\ waiting = None) => told = last

nothingWaitsOnceItLeft == ~live => waiting = None

aCallIsForTheLastAsked == [][called' # None => called' = last']_vars

aChangedDelayLeavesWhatWaits ==
  [][(openDelays' # openDelays \/ closeDelays' # closeDelays) => waiting' = waiting]_vars

whatWaitsEnds == (waiting # None) ~> (waiting = None)
====
