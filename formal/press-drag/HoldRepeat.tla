---- MODULE HoldRepeat ----
EXTENDS Naturals, Sequences

Most == 3

VARIABLES repeats, held, count, waiting, called
vars == <<repeats, held, count, waiting, called>>

Init ==
  /\ repeats \in BOOLEAN
  /\ held = FALSE
  /\ count = 0
  /\ waiting = "none"
  /\ called = <<>>

Goes(times, calls) ==
  /\ held' = TRUE
  /\ count' = IF times > Most THEN Most ELSE times
  /\ waiting' = IF ~repeats THEN "none" ELSE IF times = 1 THEN "delay" ELSE "interval"
  /\ called' = calls
  /\ UNCHANGED repeats

Ends(calls) ==
  /\ held' = FALSE
  /\ count' = 0
  /\ waiting' = "none"
  /\ called' = calls
  /\ UNCHANGED repeats

start == Goes(1, <<"onStart", "onTrigger">>) /\ TRUE
start_ending == Ends(<<"onStart", "onTrigger", "onStop">>) /\ TRUE
start_refused == Ends(<<"onStart", "onStop">>) /\ TRUE

due == waiting # "none" /\ Goes(count + 1, <<"onTrigger">>)
due_ending == waiting # "none" /\ Ends(<<"onTrigger", "onStop">>)
due_restarting == waiting # "none" /\ Goes(1, <<"onTrigger", "onStart", "onTrigger">>)

stop == Ends(IF held THEN <<"onStop">> ELSE <<>>) /\ TRUE

option ==
  /\ repeats' = ~repeats
  /\ called' = <<>>
  /\ UNCHANGED <<held, count, waiting>>

Next == start \/ start_ending \/ start_refused \/ due \/ due_ending \/ due_restarting \/ stop \/ option

Spec == Init /\ [][Next]_vars

Calls(call) == \E at \in DOMAIN called : called[at] = call

everyStateIsKnown ==
  /\ repeats \in BOOLEAN
  /\ held \in BOOLEAN
  /\ count \in 0..Most
  /\ waiting \in {"none", "delay", "interval"}
  /\ held = (count > 0)

onlyAHoldWaits == waiting # "none" => held

theFirstWaitIsTheDelay ==
  /\ waiting = "delay" => count = 1
  /\ waiting = "interval" => count > 1

everyHoldIsToldItsStop ==
  [][/\ held /\ ~held' => Calls("onStop")'
     /\ Calls("onStop")' => ~held']_vars

nothingRunsWithoutAHold ==
  [][~held /\ Calls("onTrigger")' => Calls("onStart")']_vars

aChangeOfTheOptionsRunsNothing ==
  [][repeats' # repeats => called' = <<>> /\ waiting' = waiting]_vars
====
