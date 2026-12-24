---- MODULE Timers ----
EXTENDS Naturals

Hooks == {"timeout", "interval", "idle"}
Delays == {1, 2}

VARIABLES hook, auto, delay, left, value, called, gone
vars == <<hook, auto, delay, left, value, called, gone>>

Init ==
  /\ hook \in Hooks
  /\ auto \in (IF hook = "idle" THEN {TRUE} ELSE BOOLEAN)
  /\ delay \in Delays
  /\ left = IF auto THEN delay ELSE 0
  /\ value \in (IF hook = "idle" THEN BOOLEAN ELSE {hook = "interval" /\ auto})
  /\ called = FALSE
  /\ gone = FALSE

Commanded == hook \in {"timeout", "interval"}

Leaves(next) ==
  /\ left' = next
  /\ value' = IF hook = "interval" /\ ~gone THEN next > 0 ELSE value
  /\ UNCHANGED <<hook, auto, gone>>

start ==
  /\ Commanded
  /\ Leaves(IF left = 0 /\ ~gone THEN delay ELSE left)
  /\ called' = FALSE
  /\ UNCHANGED delay

stop ==
  /\ Commanded
  /\ Leaves(0)
  /\ called' = FALSE
  /\ UNCHANGED delay

toggle ==
  /\ hook = "interval"
  /\ Leaves(IF left = 0 /\ ~gone THEN delay ELSE 0)
  /\ called' = FALSE
  /\ UNCHANGED delay

changeDelay ==
  /\ ~gone
  /\ delay' \in Delays \ {delay}
  /\ called' = FALSE
  /\ Leaves(IF hook = "timeout"
            THEN IF auto THEN delay' ELSE left
            ELSE IF hook = "idle" \/ left > 0 THEN delay' ELSE 0)

act ==
  /\ hook = "idle"
  /\ left' = IF gone THEN 0 ELSE delay
  /\ value' = (gone /\ value)
  /\ called' = FALSE
  /\ UNCHANGED <<hook, auto, delay, gone>>

wait ==
  /\ left > 0
  /\ IF hook = "idle"
     THEN /\ left' = left - 1
          /\ value' = (value \/ left = 1)
          /\ called' = FALSE
          /\ UNCHANGED <<hook, auto, gone>>
     ELSE /\ called' = (left = 1)
          /\ Leaves(IF left = 1 /\ hook = "interval" THEN delay ELSE left - 1)
  /\ UNCHANGED delay

waitAndStartInTheCallback ==
  /\ Commanded
  /\ left = 1
  /\ called' = TRUE
  /\ Leaves(delay)
  /\ UNCHANGED delay

waitAndStopInTheCallback ==
  /\ Commanded
  /\ left = 1
  /\ called' = TRUE
  /\ Leaves(0)
  /\ UNCHANGED delay

dispose ==
  /\ ~gone
  /\ gone' = TRUE
  /\ left' = 0
  /\ called' = FALSE
  /\ UNCHANGED <<hook, auto, delay, value>>

Next ==
  \/ start
  \/ stop
  \/ toggle
  \/ changeDelay
  \/ act
  \/ wait
  \/ waitAndStartInTheCallback
  \/ waitAndStopInTheCallback
  \/ dispose

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ hook \in Hooks
  /\ auto \in BOOLEAN
  /\ delay \in Delays
  /\ left \in 0..2
  /\ value \in BOOLEAN
  /\ called \in BOOLEAN
  /\ gone \in BOOLEAN

anIntervalIsActiveWhileItTicks == (hook = "interval" /\ ~gone) => (value = (left > 0))

aUserWhoIsActiveIsWaitedFor == (hook = "idle" /\ ~gone /\ ~value) => left > 0

nothingWaitsAfterDispose == gone => left = 0

aWaitThatFollowsTheDelayFitsIt == (auto \/ hook # "timeout") => left <= delay

aCallEndsAWait == [][called' => left = 1]_vars

aSecondStartKeepsTheFirstWait == [][(start /\ left > 0) => left' = left]_vars

aTimeoutCallsOnce == [][(wait /\ called' /\ hook = "timeout") => left' = 0]_vars

aChangedDelayStartsNoStoppedInterval ==
  [][(changeDelay /\ hook = "interval" /\ left = 0) => left' = 0]_vars

nothingRunsAfterDispose == [][gone => (~called' /\ left' = 0 /\ value' = value)]_vars
====
