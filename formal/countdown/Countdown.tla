---- MODULE Countdown ----
EXTENDS Integers

Forever == 6
None == -1
Invalid == -2
Targets == {None, Invalid, 2, 5}
Starts == {Invalid, 0, 3}
Intervals == {1, 2}

VARIABLES now, target, from, interval, auto, count, running, end, origin, due, completed, called
settings == <<target, from, interval, auto>>
held == <<count, running, end, origin, due, completed>>
vars == <<now, target, from, interval, auto, count, running, end, origin, due, completed, called>>

Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a > b THEN a ELSE b

Left(to) == IF to = Invalid THEN 0 ELSE Max(0, to - now)
Counted(base) == IF base = Invalid THEN 0 ELSE base
RoundedUp(left, step) == ((left + step - 1) \div step) * step
NextLine(from0, step) == now + ((from0 - now - 1) % step) + 1
NearestLine(from0, step) == from0 + ((2 * (now - from0) + step) \div (2 * step)) * step

AfterALateTick(step) ==
  LET left == end - NearestLine(origin, step)
  IN IF left > 0 THEN left ELSE left + step

Hold(c, f) ==
  /\ count' = c
  /\ completed' = f
  /\ running' = FALSE
  /\ end' = 0
  /\ origin' = 0
  /\ due' = 0

Run(c, to, grid, at) ==
  /\ count' = c
  /\ completed' = FALSE
  /\ running' = TRUE
  /\ end' = to
  /\ origin' = grid
  /\ due' = at

Finish(to) == Hold(0, completed \/ to # Invalid)

StartFrom(c, to, base, step) ==
  LET finish == IF to # None THEN to
                ELSE IF c > 0 THEN now + c
                ELSE IF base = Invalid THEN Invalid
                ELSE now + base
      left == Left(finish)
      grid == IF to = None THEN now ELSE to
  IN IF left = 0
     THEN Finish(finish)
     ELSE Run(IF to = None THEN left ELSE RoundedUp(left, step),
              finish, grid, Min(finish, NextLine(grid, step)))

Restore(to, base) == Hold(IF to = None THEN Counted(base) ELSE Left(to), completed)

Same == UNCHANGED held

Calls(ticks) ==
  LET completes == completed' /\ ~completed
  IN called' = IF ticks /\ completes THEN "onTickThenOnComplete"
               ELSE IF ticks THEN "onTick"
               ELSE IF completes THEN "onComplete"
               ELSE "none"

Init ==
  /\ now = 0
  /\ target \in Targets
  /\ from \in Starts
  /\ interval \in Intervals
  /\ auto \in BOOLEAN
  /\ count = IF target = None THEN Counted(from) ELSE 0
  /\ running = FALSE
  /\ end = 0
  /\ origin = 0
  /\ due = 0
  /\ completed = FALSE
  /\ called = "unmounted"

mount ==
  /\ called = "unmounted"
  /\ IF auto THEN StartFrom(count, target, from, interval) ELSE Restore(target, from)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, settings>>

Mounted == called # "unmounted"

wait ==
  /\ Mounted
  /\ now < Forever
  /\ now' = now + 1
  /\ called' = "none"
  /\ UNCHANGED <<settings, held>>

tick ==
  /\ Mounted
  /\ running
  /\ now >= due
  /\ LET left == IF now >= end THEN 0 ELSE AfterALateTick(interval)
     IN IF left = 0
        THEN Finish(end)
        ELSE Run(left, end, origin, Min(end, end - left + interval))
  /\ Calls(TRUE)
  /\ UNCHANGED <<now, settings>>

start ==
  /\ Mounted
  /\ IF running THEN Same ELSE StartFrom(count, target, from, interval)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, settings>>

stop ==
  /\ Mounted
  /\ IF running THEN Hold(Left(end), completed) ELSE Same
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, settings>>

reset ==
  /\ Mounted
  /\ Restore(target, from)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, settings>>

SetTarget(to) ==
  /\ Mounted
  /\ to # target
  /\ target' = to
  /\ IF to = None THEN Restore(to, from)
     ELSE IF Left(to) = 0 THEN Finish(to)
     ELSE IF running
          THEN Run(RoundedUp(Left(to), interval), to, to, Min(to, NextLine(to, interval)))
     ELSE IF auto THEN StartFrom(count, to, from, interval)
     ELSE Restore(to, from)
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, from, interval, auto>>

target_none == SetTarget(None) /\ TRUE
target_invalid == SetTarget(Invalid) /\ TRUE
target_2 == SetTarget(2) /\ TRUE
target_5 == SetTarget(5) /\ TRUE

SetFrom(base) ==
  /\ Mounted
  /\ base # from
  /\ from' = base
  /\ IF ~running /\ target = None THEN Restore(target, base) ELSE Same
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, target, interval, auto>>

from_invalid == SetFrom(Invalid) /\ TRUE
from_0 == SetFrom(0) /\ TRUE
from_3 == SetFrom(3) /\ TRUE

SetInterval(step) ==
  /\ Mounted
  /\ step # interval
  /\ interval' = step
  /\ IF running THEN Run(count, end, origin, Min(end, NextLine(origin, step))) ELSE Same
  /\ Calls(FALSE)
  /\ UNCHANGED <<now, target, from, auto>>

interval_1 == SetInterval(1) /\ TRUE
interval_2 == SetInterval(2) /\ TRUE

Next ==
  \/ mount
  \/ wait
  \/ tick
  \/ start
  \/ stop
  \/ reset
  \/ target_none
  \/ target_invalid
  \/ target_2
  \/ target_5
  \/ from_invalid
  \/ from_0
  \/ from_3
  \/ interval_1
  \/ interval_2

Spec == Init /\ [][Next]_vars

Ticks == called' \in {"onTick", "onTickThenOnComplete"}
Completes == called' \in {"onComplete", "onTickThenOnComplete"}

theCountIsNeverNegative == count >= 0

aRunHasTimeLeftAndATickToCome == running => count > 0 /\ due > 0 /\ due <= end /\ ~completed

withATargetARunEndsAtIt == running /\ target # None => end = target

anInvalidTargetNeitherCountsNorRuns == target = Invalid /\ Mounted => count = 0 /\ ~running

itCompletesOnceAtZero ==
  [][Completes => ~completed /\ completed' /\ count' = 0 /\ ~running']_vars

anInvalidTargetNeverCompletes == [][target' = Invalid => ~Completes]_vars

anInvalidStartNeverCompletes ==
  [][target' = None /\ from' = Invalid /\ ~running => ~Completes]_vars

itCompletesAgainOnlyOnceItHasRun == [][completed /\ ~completed' => running']_vars

aTickIsTheTimeLeftToTheNearestIntervalAboveZero ==
  [][Ticks => /\ 2 * (Max(0, end - now) - count') <= interval
              /\ \/ 2 * (count' - Max(0, end - now)) <= interval
                 \/ count' <= interval /\ running']_vars

aTickBeforeTheEndNeverFinishesIt ==
  [][Ticks /\ now < end => running' /\ count' > 0]_vars

aTickThatRunsOnPlansALaterOne == [][Ticks /\ running' => due' > now]_vars

atItsEndATickStopsIt == [][Ticks /\ now >= end => ~running' /\ count' = 0]_vars

aRunIgnoresCountStart == [][from' # from /\ running => UNCHANGED held]_vars
====
