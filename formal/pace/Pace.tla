---- MODULE Pace ----
EXTENDS Integers

Wait == 2
Off == -1
Limits == {0, 1, 3}
Pacings == {"debouncedCall", "debouncedValue", "throttle"}
Phases == {"idle", "cooling", "queued", "surplus"}

VARIABLES pacing, leading, limit, flushes, phase, quietIn, limitIn, waited, age, ran, gone
setup == <<pacing, limit, flushes>>
vars == <<setup, leading, phase, quietIn, limitIn, waited, age, ran, gone>>

Waits == phase \in {"queued", "surplus"}
Smaller(a, b) == IF a < b THEN a ELSE b
Counted(left) == IF left = Off THEN Off ELSE left - 1

Init ==
  /\ pacing \in Pacings
  /\ leading \in (IF pacing = "throttle" THEN {TRUE} ELSE BOOLEAN)
  /\ limit \in (IF pacing = "debouncedCall" THEN Limits ELSE {0})
  /\ flushes \in (IF pacing = "debouncedCall" THEN BOOLEAN ELSE {FALSE})
  /\ phase = "idle"
  /\ quietIn = Off
  /\ limitIn = Off
  /\ waited = 0
  /\ age = Wait
  /\ ran = FALSE
  /\ gone = FALSE

Rest ==
  /\ phase' = "idle"
  /\ quietIn' = Off
  /\ limitIn' = Off
  /\ waited' = 0

AfterCall ==
  CASE phase = "idle" -> IF leading THEN "cooling" ELSE "queued"
    [] phase = "cooling" -> IF pacing = "debouncedCall" THEN "surplus" ELSE "queued"
    [] OTHER -> phase

call ==
  /\ ~gone
  /\ phase' = AfterCall
  /\ quietIn' = IF phase = "idle" \/ pacing # "throttle" THEN Wait ELSE quietIn
  /\ limitIn' = IF limitIn = Off /\ limit > 0 THEN limit ELSE limitIn
  /\ ran' = (phase = "idle" /\ leading)
  /\ age' = IF ran' \/ pacing # "throttle" THEN 0 ELSE age
  /\ UNCHANGED <<setup, leading, waited, gone>>

callThatThrows ==
  /\ ~gone
  /\ phase = "idle"
  /\ leading
  /\ Rest
  /\ ran' = TRUE
  /\ age' = Wait
  /\ UNCHANGED <<setup, leading, gone>>

tick ==
  /\ age < Wait \/ phase # "idle"
  /\ quietIn # 0
  /\ limitIn # 0
  /\ quietIn' = Counted(quietIn)
  /\ limitIn' = Counted(limitIn)
  /\ waited' = IF Waits /\ limit > 0 THEN Smaller(waited + 1, limit + 1) ELSE 0
  /\ age' = Smaller(age + 1, Wait)
  /\ ran' = FALSE
  /\ UNCHANGED <<setup, leading, phase, gone>>

quietEnds ==
  /\ quietIn = 0
  /\ ran' = (phase = "queued")
  /\ IF phase = "queued" /\ pacing = "throttle"
       THEN /\ phase' = "cooling"
            /\ quietIn' = Wait
            /\ waited' = 0
            /\ age' = 0
            /\ UNCHANGED limitIn
       ELSE Rest /\ UNCHANGED age
  /\ UNCHANGED <<setup, leading, gone>>

quietEndsAndThrows ==
  /\ quietIn = 0
  /\ phase = "queued"
  /\ pacing = "throttle"
  /\ Rest
  /\ ran' = TRUE
  /\ age' = Wait
  /\ UNCHANGED <<setup, leading, gone>>

limitEnds ==
  /\ limitIn = 0
  /\ ran' = Waits
  /\ IF Waits THEN Rest ELSE limitIn' = Off /\ UNCHANGED <<phase, quietIn, waited>>
  /\ UNCHANGED <<setup, leading, age, gone>>

flush ==
  /\ ~gone
  /\ pacing # "throttle"
  /\ ran' = Waits
  /\ Rest
  /\ UNCHANGED <<setup, leading, age, gone>>

cancel ==
  /\ ~gone
  /\ pacing # "throttle"
  /\ ran' = FALSE
  /\ Rest
  /\ UNCHANGED <<setup, leading, age, gone>>

switchLeading ==
  /\ ~gone
  /\ pacing # "throttle"
  /\ leading' = ~leading
  /\ ran' = FALSE
  /\ UNCHANGED <<setup, phase, quietIn, limitIn, waited, age, gone>>

leave ==
  /\ ~gone
  /\ gone' = TRUE
  /\ ran' = (flushes /\ Waits)
  /\ Rest
  /\ UNCHANGED <<setup, leading, age>>

Next ==
  \/ call
  \/ callThatThrows
  \/ tick
  \/ quietEnds
  \/ quietEndsAndThrows
  \/ limitEnds
  \/ flush
  \/ cancel
  \/ switchLeading
  \/ leave

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ phase \in Phases
  /\ quietIn \in Off..Wait
  /\ limitIn \in Off..3
  /\ waited \in 0..4
  /\ age \in 0..Wait
  /\ {ran, gone, leading, flushes} \subseteq BOOLEAN

timersRunOnlyWhileItIsNotIdle ==
  /\ (quietIn # Off) = (phase # "idle")
  /\ limitIn # Off => phase # "idle"

aCallWaitsNoLongerThanItsLimit == (Waits /\ limit > 0) => (limitIn # Off /\ waited <= limit)

theWaitEndsOnceItIsQuiet == [][quietEnds => age = Wait]_vars

aThrottleRunsAtMostOnceInAWait == [][(pacing = "throttle" /\ ran') => age = Wait]_vars

aLeadingCallRunsAtOnce == [][(call /\ phase = "idle" /\ leading) => ran']_vars

aQueuedCallIsLostOnlyByACancelOrByLeaving ==
  [][(phase = "queued" /\ phase' # "queued") => (ran' \/ cancel \/ leave)]_vars

aSurplusCallNeverRunsWhenItIsQuiet == [][(phase = "surplus" /\ quietEnds) => ~ran']_vars

nothingRunsOnceItHasLeft == [][gone => ~ran']_vars
====
