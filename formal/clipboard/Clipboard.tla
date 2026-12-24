---- MODULE Clipboard ----
EXTENDS Naturals

Copies == 1..3
Outcomes == {"none", "copied", "failed"}

VARIABLES writes, latest, outcome, by
vars == <<writes, latest, outcome, by>>

Init ==
  /\ writes = [c \in Copies |-> "unasked"]
  /\ latest = 0
  /\ outcome = "none"
  /\ by = 0

Ask(c) ==
  /\ writes[c] = "unasked"
  /\ \A earlier \in Copies : earlier < c => writes[earlier] # "unasked"
  /\ writes' = [writes EXCEPT ![c] = "pending"]
  /\ latest' = c
  /\ UNCHANGED <<outcome, by>>

Settle(c, result) ==
  /\ writes[c] = "pending"
  /\ writes' = [writes EXCEPT ![c] = "done"]
  /\ outcome' = IF c = latest THEN result ELSE outcome
  /\ by' = IF c = latest THEN c ELSE by
  /\ UNCHANGED latest

ask_1 == Ask(1) /\ TRUE
ask_2 == Ask(2) /\ TRUE
ask_3 == Ask(3) /\ TRUE
land_1 == Settle(1, "copied") /\ TRUE
land_2 == Settle(2, "copied") /\ TRUE
land_3 == Settle(3, "copied") /\ TRUE
refuse_1 == Settle(1, "failed") /\ TRUE
refuse_2 == Settle(2, "failed") /\ TRUE
refuse_3 == Settle(3, "failed") /\ TRUE

expire ==
  /\ outcome = "copied"
  /\ outcome' = "none"
  /\ by' = 0
  /\ UNCHANGED <<writes, latest>>

reset ==
  /\ latest' = 0
  /\ outcome' = "none"
  /\ by' = 0
  /\ UNCHANGED writes

ask == ask_1 \/ ask_2 \/ ask_3
land == land_1 \/ land_2 \/ land_3
refuse == refuse_1 \/ refuse_2 \/ refuse_3

Next == ask \/ land \/ refuse \/ expire \/ reset

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ \A c \in Copies : writes[c] \in {"unasked", "pending", "done"}
  /\ latest \in Copies \cup {0}
  /\ outcome \in Outcomes
  /\ by \in Copies \cup {0}

whatShowsIsACopyThatSettled ==
  /\ (outcome = "none") = (by = 0)
  /\ by # 0 => writes[by] = "done" /\ by <= latest

nothingShowsAfterAResetUntilANewCopy == latest = 0 => outcome = "none"

onlyTheLatestCopyChangesWhatShows ==
  [][\A c \in Copies :
      (writes[c] = "pending" /\ writes'[c] = "done" /\ c # latest) => UNCHANGED <<outcome, by>>]_vars

theLatestCopyAlwaysShows ==
  [][\A c \in Copies :
      (writes[c] = "pending" /\ writes'[c] = "done" /\ c = latest) => by' = c]_vars

anErrorStaysUntilACopySettlesOrAReset ==
  [][(outcome = "failed" /\ outcome' = "none") => latest' = 0]_vars
====
