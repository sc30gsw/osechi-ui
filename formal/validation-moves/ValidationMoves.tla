---- MODULE ValidationMoves ----
EXTENDS Naturals, Sequences

MaxRows == 3
MaxMoves == 2
Tickets == 1..2
Indexes == 1..MaxRows

VARIABLES rows, made, moves, runs, waiting, errors
vars == <<rows, made, moves, runs, waiting, errors>>

Unissued == [phase |-> "unissued", scope |-> "none", spots |-> <<>>, judged |-> <<>>]
Stale == [phase |-> "stale", scope |-> "none", spots |-> <<>>, judged |-> <<>>]
Done == [phase |-> "done", scope |-> "none", spots |-> <<>>, judged |-> <<>>]

Rows == {rows[at] : at \in DOMAIN rows}

Init ==
  /\ rows = <<1, 2>>
  /\ made = 2
  /\ moves \in {0, 1}
  /\ runs = [t \in Tickets |-> IF t <= moves THEN Done ELSE Unissued]
  /\ waiting = {}
  /\ errors = {}

Current(t) == runs[t].phase = "current"

FieldRunAt(t, at) == Current(t) /\ runs[t].scope = "field" /\ runs[t].spots[1] = at

Ticket == CHOOSE t \in Tickets :
  runs[t] = Unissued /\ \A earlier \in Tickets : earlier < t => runs[earlier] # Unissued

Room == \E t \in Tickets : runs[t] = Unissued

StartForm ==
  /\ Room
  /\ runs' = [t \in Tickets |->
       IF t = Ticket
       THEN [phase |-> "current", scope |-> "form",
             spots |-> [at \in DOMAIN rows |-> at], judged |-> rows]
       ELSE IF Current(t) /\ runs[t].scope = "form" THEN Stale ELSE runs[t]]
  /\ UNCHANGED <<rows, made, moves, waiting, errors>>

Cleared(at) == {e \in errors : e[1] # at}

JudgeField(at) ==
  /\ Room
  /\ runs' = [t \in Tickets |->
       IF t = Ticket
       THEN [phase |-> "current", scope |-> "field", spots |-> <<at>>, judged |-> <<rows[at]>>]
       ELSE IF FieldRunAt(t, at) THEN Stale ELSE runs[t]]
  /\ waiting' = {w \in waiting : w[1] # at}
  /\ UNCHANGED <<rows, made, moves>>

StartField(at) == JudgeField(at) /\ UNCHANGED errors

Edit(at) ==
  /\ at \in DOMAIN rows
  /\ waiting' = waiting \cup {<<at, rows[at]>>}
  /\ runs' = [t \in Tickets |-> IF FieldRunAt(t, at) THEN Stale ELSE runs[t]]
  /\ errors' = Cleared(at)
  /\ UNCHANGED <<rows, made, moves>>

Fire(at) ==
  /\ \E w \in waiting : w[1] = at
  /\ JudgeField(at)
  /\ errors' = Cleared(at)

Written(t) ==
  LET run == runs[t]
      kept == {k \in DOMAIN run.spots : run.spots[k] # 0}
      judged == {<<run.spots[k], run.judged[k]>> : k \in kept}
  IN
  IF run.scope = "form"
  THEN {e \in errors : \A k \in DOMAIN run.judged : run.judged[k] # e[2]} \cup judged
  ELSE {e \in errors : e[1] # run.spots[1]} \cup judged

Arrive(t) ==
  /\ runs[t].phase \in {"current", "stale"}
  /\ errors' = IF Current(t) THEN Written(t) ELSE errors
  /\ runs' = [runs EXCEPT ![t] = Done]
  /\ UNCHANGED <<rows, made, moves, waiting>>

Follow(run, To(_)) ==
  IF run.phase # "current"
  THEN run
  ELSE LET spots == [k \in DOMAIN run.spots |->
                       IF run.spots[k] = 0 THEN 0 ELSE To(run.spots[k])]
       IN IF run.scope = "field" /\ spots[1] = 0 THEN Stale ELSE [run EXCEPT !.spots = spots]

Shifted(set, To(_)) == {<<To(e[1]), e[2]>> : e \in {e \in set : To(e[1]) # 0}}

Move(list, To(_)) ==
  /\ moves < MaxMoves
  /\ moves' = moves + 1
  /\ rows' = list
  /\ runs' = [t \in Tickets |-> Follow(runs[t], To)]
  /\ waiting' = Shifted(waiting, To)
  /\ errors' = Shifted(errors, To)

Insert(at) ==
  /\ Len(rows) < MaxRows
  /\ at \in 1..(Len(rows) + 1)
  /\ made' = made + 1
  /\ LET To(spot) == IF spot >= at THEN spot + 1 ELSE spot
     IN Move(SubSeq(rows, 1, at - 1) \o <<made + 1>> \o SubSeq(rows, at, Len(rows)), To)

Remove(at) ==
  /\ at \in DOMAIN rows
  /\ UNCHANGED made
  /\ LET To(spot) == IF spot = at THEN 0 ELSE IF spot > at THEN spot - 1 ELSE spot
     IN Move(SubSeq(rows, 1, at - 1) \o SubSeq(rows, at + 1, Len(rows)), To)

Reorder(from, onto) ==
  /\ from \in DOMAIN rows
  /\ onto \in DOMAIN rows
  /\ from # onto
  /\ UNCHANGED made
  /\ LET To(spot) == CASE spot = from -> onto
                       [] from < spot /\ spot <= onto -> spot - 1
                       [] onto <= spot /\ spot < from -> spot + 1
                       [] OTHER -> spot
     IN Move([at \in DOMAIN rows |-> rows[CHOOSE spot \in DOMAIN rows : To(spot) = at]], To)

Replace(at) ==
  /\ at \in DOMAIN rows
  /\ made' = made + 1
  /\ LET To(spot) == IF spot = at THEN 0 ELSE spot
     IN Move([rows EXCEPT ![at] = made + 1], To)

validate == StartForm /\ TRUE

validateField_1 == 1 \in DOMAIN rows /\ StartField(1)
validateField_2 == 2 \in DOMAIN rows /\ StartField(2)
validateField_3 == 3 \in DOMAIN rows /\ StartField(3)

edit_1 == Edit(1) /\ TRUE
edit_2 == Edit(2) /\ TRUE
edit_3 == Edit(3) /\ TRUE

fire_1 == Fire(1) /\ TRUE
fire_2 == Fire(2) /\ TRUE
fire_3 == Fire(3) /\ TRUE

arrive_1 == Arrive(1) /\ TRUE
arrive_2 == Arrive(2) /\ TRUE

insert_1 == Insert(1) /\ TRUE
insert_2 == Insert(2) /\ TRUE
insert_3 == Insert(3) /\ TRUE

remove_1 == Remove(1) /\ TRUE
remove_2 == Remove(2) /\ TRUE
remove_3 == Remove(3) /\ TRUE

reorder_1_2 == Reorder(1, 2) /\ TRUE
reorder_1_3 == Reorder(1, 3) /\ TRUE
reorder_2_1 == Reorder(2, 1) /\ TRUE
reorder_2_3 == Reorder(2, 3) /\ TRUE
reorder_3_1 == Reorder(3, 1) /\ TRUE
reorder_3_2 == Reorder(3, 2) /\ TRUE

replace_1 == Replace(1) /\ TRUE
replace_2 == Replace(2) /\ TRUE
replace_3 == Replace(3) /\ TRUE

validateField == validateField_1 \/ validateField_2 \/ validateField_3

edit == edit_1 \/ edit_2 \/ edit_3

fire == fire_1 \/ fire_2 \/ fire_3

arrive == arrive_1 \/ arrive_2

insert == insert_1 \/ insert_2 \/ insert_3

remove == remove_1 \/ remove_2 \/ remove_3

reorder ==
  reorder_1_2 \/ reorder_1_3 \/ reorder_2_1 \/ reorder_2_3 \/ reorder_3_1 \/ reorder_3_2

replace == replace_1 \/ replace_2 \/ replace_3

Next ==
  validate \/ validateField \/ edit \/ fire \/ arrive \/ insert \/ remove \/ reorder \/ replace

Spec == Init /\ [][Next]_vars

everyErrorStandsOnTheRowItJudged ==
  \A e \in errors : e[1] \in DOMAIN rows /\ rows[e[1]] = e[2]

aCurrentRunPointsAtTheRowsItJudged ==
  \A t \in Tickets : Current(t) =>
    \A k \in DOMAIN runs[t].spots :
      LET spot == runs[t].spots[k] IN
      spot # 0 => spot \in DOMAIN rows /\ rows[spot] = runs[t].judged[k]

aRunLosesARowOnlyWhenTheRowLeft ==
  \A t \in Tickets : Current(t) =>
    \A k \in DOMAIN runs[t].spots : runs[t].spots[k] = 0 => runs[t].judged[k] \notin Rows

oneCurrentFieldRunPerRow ==
  \A t, other \in Tickets, at \in Indexes : FieldRunAt(t, at) /\ FieldRunAt(other, at) => t = other

aDebounceWaitsOnTheRowItWasSetFor ==
  \A w \in waiting : w[1] \in DOMAIN rows /\ rows[w[1]] = w[2]

aRowThatWaitsHasNoRunOfItsOwn ==
  \A w \in waiting, t \in Tickets : ~FieldRunAt(t, w[1])

aResultKeepsTheErrorsOfTheRowsItDidNotJudge ==
  [][\A t \in Tickets :
       Current(t) /\ runs'[t] = Done =>
         \A e \in errors :
           (\A k \in DOMAIN runs[t].judged : runs[t].judged[k] # e[2]) => e \in errors']_vars
====
