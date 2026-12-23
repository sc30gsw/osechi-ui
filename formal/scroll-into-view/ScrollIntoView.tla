---- MODULE ScrollIntoView ----
EXTENDS Naturals

Last == 2
Phases == {"idle", "running", "stopping"}
Calls == {"none", "onScrollFinish", "onScrollCancel"}

VARIABLES phase, progress, cancelable, called
vars == <<phase, progress, cancelable, called>>

Init ==
  /\ phase = "idle"
  /\ progress = 0
  /\ cancelable \in BOOLEAN
  /\ called = "none"

scroll ==
  /\ phase' = "running"
  /\ progress' = 0
  /\ called' = "none"
  /\ UNCHANGED cancelable

scrollAtOnce ==
  /\ phase' = "idle"
  /\ progress' = Last
  /\ called' = "onScrollFinish"
  /\ UNCHANGED cancelable

frame ==
  /\ phase # "idle"
  /\ progress' = progress + 1
  /\ IF phase = "stopping"
       THEN phase' = "idle" /\ called' = "onScrollCancel"
       ELSE IF progress' = Last
         THEN phase' = "idle" /\ called' = "onScrollFinish"
         ELSE phase' = phase /\ called' = "none"
  /\ UNCHANGED cancelable

userScrolls ==
  /\ phase' = IF cancelable /\ phase = "running" THEN "stopping" ELSE phase
  /\ called' = "none"
  /\ UNCHANGED <<progress, cancelable>>

cancel ==
  /\ phase' = "idle"
  /\ called' = "none"
  /\ UNCHANGED <<progress, cancelable>>

switchCancelable ==
  /\ cancelable' = ~cancelable
  /\ called' = "none"
  /\ UNCHANGED <<phase, progress>>

Next ==
  \/ scroll
  \/ scrollAtOnce
  \/ frame
  \/ userScrolls
  \/ cancel
  \/ switchCancelable

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ phase \in Phases
  /\ progress \in 0..Last
  /\ cancelable \in BOOLEAN
  /\ called \in Calls

aRunningScrollIsNotAtItsTarget == phase # "idle" => progress < Last

aFinishedScrollIsAtItsTarget ==
  called = "onScrollFinish" => (phase = "idle" /\ progress = Last)

onlyAUserEndsAScrollWithOnScrollCancel ==
  [][called' = "onScrollCancel" => (phase = "stopping" /\ phase' = "idle")]_vars

aScrollThatIsNotCancelableIsNotStopped ==
  [][(phase = "running" /\ phase' = "stopping") => cancelable]_vars

aScrollAnswersTheUserAtTheNextFrame ==
  [][(phase = "stopping" /\ frame) => (phase' = "idle" /\ called' = "onScrollCancel")]_vars

everyScrollEndsUnlessItIsStartedAgain ==
  [][(phase # "idle" /\ frame) => (phase' = "idle" \/ progress' > progress)]_vars
====
