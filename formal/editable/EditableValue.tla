---- MODULE EditableValue ----
EXTENDS Integers

None == -1
Values == {0, 1}
Keepers == {"own", "takes", "refuses"}

VARIABLES valueKeeper, editingKeeper, locked, value, editing, start, called
keepers == <<valueKeeper, editingKeeper>>
held == <<value, editing, start>>
vars == <<keepers, locked, held, called>>

Quiet == [onChange |-> None, onEditingChange |-> "none", commits |-> None, reverts |-> None]

Kept(before, asked) == IF valueKeeper = "refuses" THEN before ELSE asked
Told(before, asked) == IF valueKeeper = "own" /\ before = asked THEN None ELSE asked
Entered == editingKeeper # "refuses"
Left == editingKeeper # "refuses"

Init ==
  /\ valueKeeper \in Keepers
  /\ editingKeeper \in Keepers
  /\ locked \in BOOLEAN
  /\ value \in Values
  /\ editing \in BOOLEAN
  /\ start = IF editing THEN value ELSE None
  /\ called = Quiet

Same == called' = Quiet /\ UNCHANGED <<keepers, locked, held>>

edit ==
  IF locked \/ editing THEN Same
  ELSE /\ editing' = Entered
       /\ start' = IF Entered THEN value ELSE None
       /\ called' = [Quiet EXCEPT !.onEditingChange = "true"]
       /\ UNCHANGED <<keepers, locked, value>>

LeaveWith(shown, revert, told) ==
  /\ editing' = ~Left
  /\ start' = IF Left THEN None ELSE start
  /\ value' = IF revert THEN Kept(shown, start) ELSE shown
  /\ called' = [onChange |-> IF revert THEN Told(shown, start) ELSE told,
                onEditingChange |-> "false",
                commits |-> IF revert THEN None ELSE shown,
                reverts |-> IF revert THEN start ELSE None]
  /\ UNCHANGED <<keepers, locked>>

submit == IF ~editing THEN Same ELSE LeaveWith(value, FALSE, None)
cancel == IF ~editing THEN Same ELSE LeaveWith(value, TRUE, None)

Set(next) ==
  /\ value' = Kept(value, next)
  /\ called' = [Quiet EXCEPT !.onChange = Told(value, next)]
  /\ UNCHANGED <<keepers, locked, editing, start>>

set_0 == Set(0) /\ TRUE
set_1 == Set(1) /\ TRUE

SetThenSubmit(next) ==
  /\ editing
  /\ LeaveWith(Kept(value, next), FALSE, Told(value, next))

set_0_submit == SetThenSubmit(0) /\ TRUE
set_1_submit == SetThenSubmit(1) /\ TRUE

lock_flip == locked' = ~locked /\ called' = Quiet /\ UNCHANGED <<keepers, held>>

AppWrites(next) ==
  /\ valueKeeper # "own"
  /\ value # next
  /\ value' = next
  /\ called' = Quiet
  /\ UNCHANGED <<keepers, locked, editing, start>>

write_0 == AppWrites(0) /\ TRUE
write_1 == AppWrites(1) /\ TRUE

app_opens ==
  /\ editingKeeper # "own"
  /\ ~editing
  /\ editing' = TRUE
  /\ start' = value
  /\ called' = Quiet
  /\ UNCHANGED <<keepers, locked, value>>

app_closes ==
  /\ editingKeeper # "own"
  /\ editing
  /\ editing' = FALSE
  /\ start' = None
  /\ called' = Quiet
  /\ UNCHANGED <<keepers, locked, value>>

Next ==
  \/ edit
  \/ submit
  \/ cancel
  \/ set_0
  \/ set_1
  \/ set_0_submit
  \/ set_1_submit
  \/ lock_flip
  \/ write_0
  \/ write_1
  \/ app_opens
  \/ app_closes

Spec == Init /\ [][Next]_vars

itRemembersTheStartOnlyWhileItEdits == (start = None) <=> ~editing

onlyAnEditIsCommittedOrReverted ==
  [][called'.commits # None \/ called'.reverts # None => editing]_vars

anEditEndsInOneWay == [][called'.commits = None \/ called'.reverts = None]_vars

itCommitsTheValueItShows == [][called'.commits # None => called'.commits = value']_vars

aCancelAsksForTheValueAtTheStart ==
  [][called'.reverts # None => called'.reverts = start /\ value' \in {start, value}]_vars

aCancelGivesTheStartBackUnlessTheAppRefuses ==
  [][called'.reverts # None /\ valueKeeper # "refuses" => value' = start]_vars

aLockedValueStartsNoEdit ==
  [][locked /\ called'.onEditingChange = "true" => FALSE]_vars

theStartStaysWhileItEdits == [][editing /\ editing' => start' = start]_vars

anAppThatRefusesKeepsWhatItHolds ==
  [][/\ valueKeeper = "refuses" /\ called' # Quiet => value' = value
     /\ editingKeeper = "refuses" /\ called' # Quiet => editing' = editing]_vars
====
