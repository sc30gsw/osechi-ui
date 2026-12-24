---- MODULE Scrub ----
EXTENDS Sequences

Hooks == {"move", "radialMove"}
Phases == {"resting", "dragging", "waiting", "ending"}
Names == {"start", "change", "changeEnd", "end"}

VARIABLES hook, phase, over, calls
vars == <<hook, phase, over, calls>>

Init ==
  /\ hook \in Hooks
  /\ phase = "resting"
  /\ over = FALSE
  /\ calls = <<>>

Radial == hook = "radialMove"
Active == phase \in {"dragging", "waiting"}

Become(next, made) ==
  /\ phase' = next
  /\ calls' = made
  /\ UNCHANGED <<hook, over>>

press ==
  /\ ~over
  /\ IF Radial
     THEN Become("dragging", IF Active THEN <<"change">> ELSE <<"start", "change">>)
     ELSE Become("waiting",
            IF Active THEN <<>>
            ELSE IF phase = "ending" THEN <<"end", "start">>
            ELSE <<"start">>)

move ==
  /\ Active
  /\ IF Radial
     THEN Become("dragging", <<"change">>)
     ELSE Become("waiting", <<>>)

frame ==
  /\ phase = "waiting"
  /\ Become("dragging", <<"change">>)

release ==
  /\ Active
  /\ IF Radial
     THEN Become("resting", <<"change", "changeEnd", "end">>)
     ELSE Become("ending", IF phase = "waiting" THEN <<"change">> ELSE <<>>)

cancel ==
  /\ Active
  /\ IF Radial
     THEN Become("resting", <<"changeEnd", "end">>)
     ELSE Become("ending", IF phase = "waiting" THEN <<"change">> ELSE <<>>)

settle ==
  /\ phase = "ending"
  /\ Become("resting", <<"end">>)

elementGone ==
  /\ ~over
  /\ Become("resting",
       IF phase = "resting" THEN <<>>
       ELSE IF Radial THEN <<"changeEnd", "end">>
       ELSE <<"end">>)

dispose ==
  /\ ~over
  /\ phase' = "resting"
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

everyStateIsKnown ==
  /\ hook \in Hooks
  /\ phase \in Phases
  /\ over \in BOOLEAN
  /\ \A i \in DOMAIN calls : calls[i] \in Names

onlyADragOfMoveWaits == phase \in {"waiting", "ending"} => ~Radial

nothingIsLeftOnceOver == over => (phase = "resting" /\ calls = <<>>)

everyDragStartsOnce == [][Has("start") = (~Active /\ Active')]_vars

everyDragEndsOnce ==
  [][Has("end") = (phase # "resting" /\ (phase' = "resting" \/ (phase = "ending" /\ Active')) /\ ~over')]_vars

aChangeComesOnlyInADrag == [][Has("change") => (Active \/ Active')]_vars

theLastChangeComesBeforeTheEnd ==
  [][Has("end") => (LastIs("end") \/ (calls' = <<"end", "start">>))]_vars

aReleaseLosesNoPosition ==
  [][(phase = "waiting" /\ phase' = "ending") => FirstIs("change")]_vars

aReleasedDragEnds == phase = "ending" ~> phase # "ending"
====
