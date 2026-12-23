---- MODULE Scrub ----
EXTENDS Sequences

Hooks == {"move", "radialMove"}
Names == {"start", "change", "changeEnd", "end"}

VARIABLES hook, active, waiting, ending, over, calls
vars == <<hook, active, waiting, ending, over, calls>>

Init ==
  /\ hook \in Hooks
  /\ active = FALSE
  /\ waiting = FALSE
  /\ ending = FALSE
  /\ over = FALSE
  /\ calls = <<>>

Radial == hook = "radialMove"

Become(isActive, isWaiting, isEnding, made) ==
  /\ active' = isActive
  /\ waiting' = isWaiting
  /\ ending' = isEnding
  /\ calls' = made
  /\ UNCHANGED <<hook, over>>

press ==
  /\ ~over
  /\ IF Radial
     THEN Become(TRUE, FALSE, FALSE, IF active THEN <<"change">> ELSE <<"start", "change">>)
     ELSE Become(TRUE, TRUE, FALSE,
            IF active THEN <<>> ELSE IF ending THEN <<"end", "start">> ELSE <<"start">>)

move ==
  /\ active
  /\ IF Radial
     THEN Become(TRUE, FALSE, FALSE, <<"change">>)
     ELSE Become(TRUE, TRUE, FALSE, <<>>)

frame ==
  /\ waiting
  /\ Become(active, FALSE, ending, <<"change">>)

release ==
  /\ active
  /\ IF Radial
     THEN Become(FALSE, FALSE, FALSE, <<"change", "changeEnd", "end">>)
     ELSE Become(FALSE, FALSE, TRUE, IF waiting THEN <<"change">> ELSE <<>>)

cancel ==
  /\ active
  /\ IF Radial
     THEN Become(FALSE, FALSE, FALSE, <<"changeEnd", "end">>)
     ELSE Become(FALSE, FALSE, TRUE, IF waiting THEN <<"change">> ELSE <<>>)

settle ==
  /\ ending
  /\ Become(FALSE, FALSE, FALSE, <<"end">>)

elementGone ==
  /\ ~over
  /\ Become(FALSE, FALSE, FALSE,
       IF ~active /\ ~ending THEN <<>>
       ELSE IF Radial THEN <<"changeEnd", "end">>
       ELSE <<"end">>)

dispose ==
  /\ ~over
  /\ active' = FALSE
  /\ waiting' = FALSE
  /\ ending' = FALSE
  /\ over' = TRUE
  /\ calls' = <<>>
  /\ UNCHANGED hook

Next ==
  \/ press
  \/ move
  \/ frame
  \/ release
  \/ cancel
  \/ settle
  \/ elementGone
  \/ dispose

Spec == Init /\ [][Next]_vars /\ WF_vars(settle)

Has(name) == \E i \in DOMAIN calls' : calls'[i] = name
FirstIs(name) == calls' # <<>> /\ calls'[1] = name
LastIs(name) == calls' # <<>> /\ calls'[Len(calls')] = name
Open == active \/ ending

everyStateIsKnown ==
  /\ hook \in Hooks
  /\ {active, waiting, ending, over} \subseteq BOOLEAN
  /\ \A i \in DOMAIN calls : calls[i] \in Names

aPositionWaitsOnlyInADragOfMove == waiting => (active /\ ~Radial)

nothingIsLeftOnceOver == over => (~active /\ ~waiting /\ ~ending /\ calls = <<>>)

everyDragStartsOnce == [][Has("start") = (~active /\ active')]_vars

everyDragEndsOnce ==
  [][Has("end") = (Open /\ (~Open' \/ (ending /\ active')) /\ ~over')]_vars

aChangeComesOnlyInADrag == [][Has("change") => (active \/ active')]_vars

theLastChangeComesBeforeTheEnd ==
  [][Has("end") => (LastIs("end") \/ (calls' = <<"end", "start">>))]_vars

aReleaseLosesNoPosition ==
  [][(waiting /\ active /\ ~active' /\ ending') => FirstIs("change")]_vars

aReleasedDragEnds == ending ~> ~ending
====
