---- MODULE Transition ----
EXTENDS Naturals, Sequences

VARIABLES mounted, phase, stage, calls, enterInstant, exitInstant, delayed
vars == <<mounted, phase, stage, calls, enterInstant, exitInstant, delayed>>
timing == <<enterInstant, exitInstant, delayed>>

Phases == {"exited", "pre-entering", "entering", "entered", "pre-exiting", "exiting"}
Stages == {"rest", "delay", "at-once", "first-frame", "second-frame", "running"}

Settled(shown) == IF shown THEN "entered" ELSE "exited"
Starts(shown) == IF shown THEN "onEnter" ELSE "onExit"
Ends(shown) == IF shown THEN "onEntered" ELSE "onExited"
Instant(shown) == IF shown THEN enterInstant ELSE exitInstant
AfterTheDelay(shown) == IF Instant(shown) THEN "at-once" ELSE "first-frame"

Init ==
  /\ mounted = FALSE
  /\ phase = "exited"
  /\ stage = "rest"
  /\ calls = <<>>
  /\ enterInstant = FALSE
  /\ exitInstant = FALSE
  /\ delayed = FALSE

toggle ==
  /\ mounted' = ~mounted
  /\ stage' = IF phase = Settled(~mounted) THEN "rest"
              ELSE IF delayed THEN "delay"
              ELSE AfterTheDelay(~mounted)
  /\ calls' = <<>>
  /\ UNCHANGED <<phase, timing>>

delayEnds ==
  /\ stage = "delay"
  /\ stage' = AfterTheDelay(mounted)
  /\ calls' = <<>>
  /\ UNCHANGED <<mounted, phase, timing>>

settleAtOnce ==
  /\ stage = "at-once"
  /\ stage' = "rest"
  /\ phase' = Settled(mounted)
  /\ calls' = <<Starts(mounted), Ends(mounted)>>
  /\ UNCHANGED <<mounted, timing>>

firstFrame ==
  /\ stage = "first-frame"
  /\ stage' = "second-frame"
  /\ phase' = IF mounted THEN "pre-entering" ELSE "pre-exiting"
  /\ calls' = <<>>
  /\ UNCHANGED <<mounted, timing>>

secondFrame ==
  /\ stage = "second-frame"
  /\ stage' = "running"
  /\ phase' = IF mounted THEN "entering" ELSE "exiting"
  /\ calls' = <<Starts(mounted)>>
  /\ UNCHANGED <<mounted, timing>>

durationEnds ==
  /\ stage = "running"
  /\ stage' = "rest"
  /\ phase' = Settled(mounted)
  /\ calls' = <<Ends(mounted)>>
  /\ UNCHANGED <<mounted, timing>>

toggleEnterInstant ==
  /\ stage = "rest"
  /\ enterInstant' = ~enterInstant
  /\ calls' = <<>>
  /\ UNCHANGED <<mounted, phase, stage, exitInstant, delayed>>

toggleExitInstant ==
  /\ stage = "rest"
  /\ exitInstant' = ~exitInstant
  /\ calls' = <<>>
  /\ UNCHANGED <<mounted, phase, stage, enterInstant, delayed>>

toggleDelayed ==
  /\ stage = "rest"
  /\ delayed' = ~delayed
  /\ calls' = <<>>
  /\ UNCHANGED <<mounted, phase, stage, enterInstant, exitInstant>>

Advance == delayEnds \/ settleAtOnce \/ firstFrame \/ secondFrame \/ durationEnds

Next == toggle \/ Advance \/ toggleEnterInstant \/ toggleExitInstant \/ toggleDelayed

Spec == Init /\ [][Next]_vars /\ WF_vars(Advance)

Called(name) == \E at \in 1..Len(calls') : calls'[at] = name

theStateIsTyped ==
  /\ mounted \in BOOLEAN
  /\ phase \in Phases
  /\ stage \in Stages
  /\ calls \in {<<>>, <<"onEnter">>, <<"onEntered">>, <<"onExit">>, <<"onExited">>,
                <<"onEnter", "onEntered">>, <<"onExit", "onExited">>}
  /\ enterInstant \in BOOLEAN
  /\ exitInstant \in BOOLEAN
  /\ delayed \in BOOLEAN

aTransitionAtRestShowsWhatMountedSays == stage = "rest" => phase = Settled(mounted)

anInstantSideNeverMoves ==
  /\ enterInstant => phase \notin {"pre-entering", "entering"}
  /\ exitInstant => phase \notin {"pre-exiting", "exiting"}

aHandlerNamesTheSideMountedSays ==
  /\ (\E at \in 1..Len(calls) : calls[at] \in {"onEnter", "onEntered"}) => mounted
  /\ (\E at \in 1..Len(calls) : calls[at] \in {"onExit", "onExited"}) => ~mounted

anEndIsCalledOnlyAfterItsStart ==
  [][/\ Called("onEntered") => (phase = "entering" \/ calls'[1] = "onEnter")
     /\ Called("onExited") => (phase = "exiting" \/ calls'[1] = "onExit")]_vars

anEndIsCalledExactlyWhenThePhaseSettles ==
  [][(phase' # phase /\ phase' \in {"entered", "exited"})
       <=> (Called("onEntered") \/ Called("onExited"))]_vars

aFlipBackToWhatShowsRunsNothing ==
  [][(toggle /\ phase = Settled(mounted')) => (stage' = "rest" /\ calls' = <<>>)]_vars

aRunningTransitionStartsFromItsHiddenSide ==
  [][phase' = "entering" /\ phase # "entering" => phase = "pre-entering"]_vars

theChildLeavesOnlyAfterItsExit ==
  [][(phase # "exited" /\ phase' = "exited") => (phase = "exiting" \/ exitInstant)]_vars

aTransitionLeftShownEnters == <>[]mounted => <>[](phase = "entered")

aTransitionLeftHiddenExits == <>[](~mounted) => <>[](phase = "exited")
====
