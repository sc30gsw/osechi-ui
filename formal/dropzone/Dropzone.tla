---- MODULE Dropzone ----
EXTENDS Naturals

Reads == {1, 2}
None == 0
Verdicts == {"idle", "accept", "reject"}

VARIABLES shown, seen, dialog, dragRead, dropRead, going, over, disabled, called
vars == <<shown, seen, dialog, dragRead, dropRead, going, over, disabled, called>>

Init ==
  /\ shown = "idle"
  /\ seen = "idle"
  /\ dialog = FALSE
  /\ dragRead = None
  /\ dropRead = None
  /\ going = [read \in Reads |-> "none"]
  /\ over = FALSE
  /\ disabled = FALSE
  /\ called = None

See == seen' = IF disabled' THEN "idle" ELSE shown'

Start(read, kind) ==
  /\ going[read] = "none"
  /\ going' = [going EXCEPT ![read] = kind]

Enter(read) ==
  /\ ~disabled
  /\ ~dialog
  /\ Start(read, "drag")
  /\ dragRead' = read
  /\ over' = TRUE
  /\ called' = None
  /\ UNCHANGED <<shown, dialog, dropRead, disabled>>
  /\ See

enterIgnored ==
  /\ disabled \/ dialog
  /\ over' = TRUE
  /\ called' = None
  /\ UNCHANGED <<shown, dialog, dragRead, dropRead, going, disabled>>
  /\ See

leave ==
  /\ over
  /\ over' = FALSE
  /\ shown' = "idle"
  /\ dragRead' = None
  /\ called' = None
  /\ UNCHANGED <<dialog, dropRead, going, disabled>>
  /\ See

Drop(read) ==
  /\ over
  /\ ~disabled
  /\ ~dialog
  /\ Start(read, "drop")
  /\ over' = FALSE
  /\ shown' = "idle"
  /\ dragRead' = None
  /\ dropRead' = read
  /\ called' = None
  /\ UNCHANGED <<dialog, disabled>>
  /\ See

dropIgnored ==
  /\ over
  /\ disabled \/ dialog
  /\ over' = FALSE
  /\ shown' = "idle"
  /\ dragRead' = None
  /\ called' = None
  /\ UNCHANGED <<dialog, dropRead, going, disabled>>
  /\ See

Paste(read) ==
  /\ ~disabled
  /\ Start(read, "drop")
  /\ dropRead' = read
  /\ called' = None
  /\ UNCHANGED <<shown, dialog, dragRead, over, disabled>>
  /\ See

openDialog ==
  /\ ~disabled
  /\ dialog' = TRUE
  /\ shown' = "idle"
  /\ dragRead' = None
  /\ called' = None
  /\ UNCHANGED <<dropRead, going, over, disabled>>
  /\ See

cancelDialog ==
  /\ dialog
  /\ dialog' = FALSE
  /\ called' = None
  /\ UNCHANGED <<shown, dragRead, dropRead, going, over, disabled>>
  /\ See

Pick(read) ==
  /\ dialog
  /\ ~disabled
  /\ Start(read, "drop")
  /\ dialog' = FALSE
  /\ dropRead' = read
  /\ called' = None
  /\ UNCHANGED <<shown, dragRead, over, disabled>>
  /\ See

pickIgnored ==
  /\ dialog
  /\ disabled
  /\ dialog' = FALSE
  /\ called' = None
  /\ UNCHANGED <<shown, dragRead, dropRead, going, over, disabled>>
  /\ See

Judge(read, verdict) ==
  /\ going[read] = "drag"
  /\ going' = [going EXCEPT ![read] = "none"]
  /\ shown' = IF dragRead = read THEN verdict ELSE shown
  /\ dragRead' = IF dragRead = read THEN None ELSE dragRead
  /\ called' = None
  /\ UNCHANGED <<dialog, dropRead, over, disabled>>
  /\ See

Arrive(read) ==
  /\ going[read] = "drop"
  /\ going' = [going EXCEPT ![read] = "none"]
  /\ dropRead' = IF dropRead = read THEN None ELSE dropRead
  /\ called' = IF dropRead = read THEN read ELSE None
  /\ UNCHANGED <<shown, dialog, dragRead, over, disabled>>
  /\ See

Fail(read) ==
  /\ going[read] # "none"
  /\ going' = [going EXCEPT ![read] = "none"]
  /\ dragRead' = IF dragRead = read THEN None ELSE dragRead
  /\ dropRead' = IF dropRead = read THEN None ELSE dropRead
  /\ called' = None
  /\ UNCHANGED <<shown, dialog, over, disabled>>
  /\ See

switchDisabled ==
  /\ disabled' = ~disabled
  /\ called' = None
  /\ UNCHANGED <<shown, dialog, dragRead, dropRead, going, over>>
  /\ See

enter_1 == Enter(1) /\ TRUE
enter_2 == Enter(2) /\ TRUE
drop_1 == Drop(1) /\ TRUE
drop_2 == Drop(2) /\ TRUE
paste_1 == Paste(1) /\ TRUE
paste_2 == Paste(2) /\ TRUE
pick_1 == Pick(1) /\ TRUE
pick_2 == Pick(2) /\ TRUE
idle_1 == Judge(1, "idle") /\ TRUE
idle_2 == Judge(2, "idle") /\ TRUE
accept_1 == Judge(1, "accept") /\ TRUE
accept_2 == Judge(2, "accept") /\ TRUE
reject_1 == Judge(1, "reject") /\ TRUE
reject_2 == Judge(2, "reject") /\ TRUE
arrive_1 == Arrive(1) /\ TRUE
arrive_2 == Arrive(2) /\ TRUE
fail_1 == Fail(1) /\ TRUE
fail_2 == Fail(2) /\ TRUE

Next ==
  \/ enter_1 \/ enter_2 \/ enterIgnored \/ leave
  \/ drop_1 \/ drop_2 \/ dropIgnored
  \/ paste_1 \/ paste_2
  \/ openDialog \/ cancelDialog \/ pick_1 \/ pick_2 \/ pickIgnored
  \/ idle_1 \/ idle_2 \/ accept_1 \/ accept_2 \/ reject_1 \/ reject_2
  \/ arrive_1 \/ arrive_2 \/ fail_1 \/ fail_2
  \/ switchDisabled

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ {shown, seen} \subseteq Verdicts
  /\ {dialog, over, disabled} \subseteq BOOLEAN
  /\ {dragRead, dropRead, called} \subseteq Reads \cup {None}
  /\ going \in [Reads -> {"none", "drag", "drop"}]

aVerdictShowsOnlyWhileADragIsOver == seen # "idle" => over

aDisabledDropzoneShowsNothing == disabled => seen = "idle"

nothingShowsUnderAnOpenDialog == dialog => seen = "idle"

theReadHeldIsGoing ==
  /\ dragRead # None => going[dragRead] = "drag"
  /\ dropRead # None => going[dropRead] = "drop"

onlyTheLatestDropReachesTheCallbacks ==
  [][called' # None => called' = dropRead]_vars

theLatestDropReachesTheCallbacks ==
  [][\A read \in Reads :
       (dropRead = read /\ (IF read = 1 THEN arrive_1 ELSE arrive_2)) => called' = read]_vars

aReadThatIsLateChangesNoVerdict ==
  [][\A read \in Reads :
       (going[read] = "drag" /\ going'[read] = "none" /\ dragRead # read) => shown' = shown]_vars

aDragUnderAnOpenDialogStartsNoRead ==
  [][(enterIgnored \/ dropIgnored) => going' = going]_vars
====
