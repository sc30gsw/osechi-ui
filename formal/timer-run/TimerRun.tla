---- MODULE TimerRun ----
EXTENDS Integers

Forever == 5
Far == 99
None == -1
Starts == {0, 3}
Targets == {None, 1, 4}
Intervals == {1, 2}

VARIABLES now, changes, countdown, start, target, interval, auto, phase, at, shown, since, due, called
options == <<changes, countdown, start, target, interval, auto>>
held == <<phase, at, shown, since, due>>
vars == <<now, options, held, called>>

Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a > b THEN a ELSE b

Now == [countdown |-> countdown, start |-> start, target |-> target, interval |-> interval]

End(s) == IF s.target # None THEN s.target ELSE IF s.countdown THEN 0 ELSE Far
Left(s, time) == IF s.countdown THEN time - End(s) ELSE End(s) - time
Counted(s, time) == IF s.countdown THEN s.start - time ELSE time - s.start
ToNextTick(s, time) == Min(s.interval - (Counted(s, time) % s.interval), Left(s, time))

Shown(s, time) ==
  IF ~s.countdown THEN time
  ELSE IF Left(s, time) <= 0 THEN End(s)
  ELSE s.start - (Counted(s, time) \div s.interval) * s.interval

Time(s) ==
  IF s.countdown THEN Max(End(s), at - (now - since)) ELSE Min(End(s), at + (now - since))

Rest(p, s, time) ==
  /\ phase' = p
  /\ at' = time
  /\ shown' = Shown(s, time)
  /\ since' = 0
  /\ due' = 0

RunFrom(s, time) ==
  IF Left(s, time) <= 0 THEN Rest("completed", s, time)
  ELSE /\ phase' = "running"
       /\ at' = time
       /\ shown' = Shown(s, time)
       /\ since' = now
       /\ due' = now + ToNextTick(s, time)

Replan(s) ==
  IF phase # "running" THEN UNCHANGED held
  ELSE /\ at' = Time(s)
       /\ since' = now
       /\ due' = now + ToNextTick(s, Time(s))
       /\ UNCHANGED <<phase, shown>>

Calls(ticks) ==
  LET completes == phase' = "completed" /\ phase # "completed"
  IN called' = IF ticks /\ completes THEN "onTickThenOnComplete"
               ELSE IF ticks THEN "onTick"
               ELSE IF completes THEN "onComplete"
               ELSE "none"

Init ==
  /\ now = 0
  /\ changes \in BOOLEAN
  /\ countdown \in BOOLEAN
  /\ start \in Starts
  /\ target \in Targets
  /\ interval \in Intervals
  /\ auto \in BOOLEAN
  /\ phase = "idle"
  /\ at = start
  /\ shown = Shown(Now, start)
  /\ since = 0
  /\ due = 0
  /\ called = "unmounted"

mount ==
  /\ called = "unmounted"
  /\ IF auto THEN RunFrom(Now, start) ELSE Rest("idle", Now, start)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, options>>

Mounted == called # "unmounted"
MayChange == Mounted /\ changes

wait ==
  /\ Mounted
  /\ now < Forever
  /\ now' = now + 1
  /\ called' = "none"
  /\ UNCHANGED <<options, held>>

tick ==
  /\ Mounted
  /\ phase = "running"
  /\ now >= due
  /\ RunFrom(Now, Time(Now))
  /\ Calls(TRUE)
  /\ UNCHANGED <<now, options>>

press_start ==
  /\ Mounted
  /\ IF phase = "running" THEN UNCHANGED held
     ELSE RunFrom(Now, IF phase = "completed" \/ Left(Now, at) <= 0 THEN start ELSE at)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, options>>

press_pause ==
  /\ Mounted
  /\ IF phase # "running" THEN UNCHANGED held
     ELSE Rest(IF Left(Now, Time(Now)) <= 0 THEN "completed" ELSE "paused", Now, Time(Now))
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, options>>

press_reset ==
  /\ Mounted
  /\ Rest("idle", Now, start)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, options>>

press_restart ==
  /\ Mounted
  /\ RunFrom(Now, start)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, options>>

countdown_flip ==
  /\ MayChange
  /\ countdown' = ~countdown
  /\ Rest("idle", [Now EXCEPT !.countdown = ~countdown], start)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, changes, start, target, interval, auto>>

SetStart(time) ==
  /\ MayChange
  /\ time # start
  /\ start' = time
  /\ Rest("idle", [Now EXCEPT !.start = time], time)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, changes, countdown, target, interval, auto>>

start_0 == SetStart(0) /\ TRUE
start_3 == SetStart(3) /\ TRUE

SetTarget(time) ==
  /\ MayChange
  /\ time # target
  /\ target' = time
  /\ Replan([Now EXCEPT !.target = time])
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, changes, countdown, start, interval, auto>>

target_none == SetTarget(None) /\ TRUE
target_1 == SetTarget(1) /\ TRUE
target_4 == SetTarget(4) /\ TRUE

SetInterval(step) ==
  /\ MayChange
  /\ step # interval
  /\ interval' = step
  /\ Replan([Now EXCEPT !.interval = step])
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, changes, countdown, start, target, auto>>

interval_1 == SetInterval(1) /\ TRUE
interval_2 == SetInterval(2) /\ TRUE

Next ==
  \/ mount
  \/ wait
  \/ tick
  \/ press_start
  \/ press_pause
  \/ press_reset
  \/ press_restart
  \/ countdown_flip
  \/ start_0
  \/ start_3
  \/ target_none
  \/ target_1
  \/ target_4
  \/ interval_1
  \/ interval_2

Spec == Init /\ [][Next]_vars

Ticks == called' \in {"onTick", "onTickThenOnComplete"}
Completes == called' \in {"onComplete", "onTickThenOnComplete"}

theTimeIsNeverNegative == at >= 0 /\ shown >= 0

onlyARunHasATickToCome == phase # "running" => due = 0 /\ since = 0

aStopwatchWithNoTargetNeverCompletes == [][~countdown' /\ target' = None => ~Completes]_vars

itCompletesOnceForEachRun ==
  [][Completes => phase # "completed" /\ phase' = "completed"]_vars

aCompletedTimerReachedItsEnd == [][Completes => Left(Now, at') <= 0]_vars

aCompletedCountdownShowsItsEnd == [][Completes /\ countdown => shown' = End(Now)]_vars

aRunStopsNowhereButAtItsEnd ==
  [][Ticks => \/ phase' = "running" /\ Left(Now, at') > 0
              \/ phase' = "completed" /\ at' = End(Now)]_vars

aTickPlansALaterOneNoLaterThanTheEnd ==
  [][Ticks /\ phase' = "running" => due' > now /\ due' <= now + Left(Now, at')]_vars

aTickLosesNoTime ==
  [][Ticks /\ phase' = "running" =>
       Counted(Now, at') = Counted(Now, at) + (now - since)]_vars

aStopwatchShowsTheExactTime == [][Ticks /\ ~countdown => shown' = at']_vars

aCountdownShowsTheTimeLeftRoundedUpToAnInterval ==
  [][Ticks /\ countdown => shown' >= at' /\ shown' - at' < interval]_vars

aPauseLosesNoTime ==
  [][phase = "running" /\ phase' = "paused" =>
       Counted(Now, at') = Counted(Now, at) + (now - since)]_vars

onlyARunIsPaused == [][phase' = "paused" => phase \in {"running", "paused"}]_vars

aNewStartOrDirectionPutsItBack ==
  [][start' # start \/ countdown' # countdown => phase' = "idle" /\ at' = start']_vars

aNewTargetOrIntervalShowsNothingNew ==
  [][target' # target \/ interval' # interval => UNCHANGED <<phase, shown>> /\ ~Completes]_vars
====
