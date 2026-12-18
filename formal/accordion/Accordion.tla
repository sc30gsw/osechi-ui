---- MODULE Accordion ----
EXTENDS Integers, FiniteSets

CONSTANTS Null

VARIABLES size, disabled, multiple, keepsOne, loop, open, focused
vars == <<size, disabled, multiple, keepsOne, loop, open, focused>>

Controls == 0..(size - 1)
Enabled == Controls \ disabled
Least(set) == CHOOSE index \in set : \A other \in set : index <= other
Greatest(set) == CHOOSE index \in set : \A other \in set : index >= other

Init ==
  /\ size = 3
  /\ disabled \in SUBSET Controls
  /\ Enabled # {}
  /\ multiple \in BOOLEAN
  /\ keepsOne \in BOOLEAN
  /\ loop \in BOOLEAN
  /\ open = {}
  /\ focused = Null

Toggled(control) ==
  IF control \in open
  THEN IF ~multiple /\ keepsOne THEN open ELSE open \ {control}
  ELSE IF multiple THEN open \cup {control} ELSE {control}

After(from) == {index \in Enabled : index > from}
Before(from) == {index \in Enabled : index < from}

Down(from) ==
  IF After(from) # {} THEN Least(After(from)) ELSE IF loop THEN Least(Enabled) ELSE from

Up(from) ==
  IF Before(from) # {} THEN Greatest(Before(from)) ELSE IF loop THEN Greatest(Enabled) ELSE from

FocusAfter(key, from) ==
  CASE key = "ArrowDown" -> Down(from)
    [] key = "ArrowUp" -> Up(from)
    [] key = "Home" -> Least(Enabled)
    [] key = "End" -> Greatest(Enabled)

PressControl(control) ==
  /\ control \in Enabled
  /\ open' = Toggled(control)
  /\ focused' = control
  /\ UNCHANGED <<size, disabled, multiple, keepsOne, loop>>

Press(key) ==
  /\ focused # Null
  /\ focused' = FocusAfter(key, focused)
  /\ UNCHANGED <<size, disabled, multiple, keepsOne, loop, open>>

AcceptsTheRequest(request) == multiple \/ ~keepsOne \/ open = {} \/ request # {}

AgentSets(request) ==
  /\ request \subseteq Enabled
  /\ multiple \/ Cardinality(request) <= 1
  /\ open' = IF AcceptsTheRequest(request) THEN request ELSE open
  /\ UNCHANGED <<size, disabled, multiple, keepsOne, loop, focused>>

pressControl_0 == PressControl(0) /\ TRUE
pressControl_1 == PressControl(1) /\ TRUE
pressControl_2 == PressControl(2) /\ TRUE
press_ArrowDown == Press("ArrowDown") /\ TRUE
press_ArrowUp == Press("ArrowUp") /\ TRUE
press_Home == Press("Home") /\ TRUE
press_End == Press("End") /\ TRUE
agentSets == AgentSets({}) /\ TRUE
agentSets_0 == AgentSets({0}) /\ TRUE
agentSets_1 == AgentSets({1}) /\ TRUE
agentSets_2 == AgentSets({2}) /\ TRUE
agentSets_0_1 == AgentSets({0, 1}) /\ TRUE
agentSets_0_2 == AgentSets({0, 2}) /\ TRUE
agentSets_1_2 == AgentSets({1, 2}) /\ TRUE
agentSets_0_1_2 == AgentSets({0, 1, 2}) /\ TRUE

Next ==
  \/ pressControl_0 \/ pressControl_1 \/ pressControl_2
  \/ press_ArrowDown \/ press_ArrowUp \/ press_Home \/ press_End
  \/ agentSets \/ agentSets_0 \/ agentSets_1 \/ agentSets_2
  \/ agentSets_0_1 \/ agentSets_0_2 \/ agentSets_1_2 \/ agentSets_0_1_2

Spec == Init /\ [][Next]_vars

focusRestsOnAnEnabledControl == focused = Null \/ focused \in Enabled

aDisabledControlNeverOpensItsItem == open \subseteq Enabled

oneItemAtMostUnlessMultiple == multiple \/ Cardinality(open) <= 1

disableCollapseKeepsAnItemOpenOncePressed ==
  (~multiple /\ keepsOne /\ focused # Null) => Cardinality(open) = 1

anAgentsRequestThatLeavesAnItemOpenIsTaken ==
  \A request \in SUBSET Enabled :
    (request # {} /\ (multiple \/ Cardinality(request) <= 1))
      => ENABLED (AgentSets(request) /\ open' = request)

aKeyMovesFocusAndLeavesTheItems ==
  [][(press_ArrowDown \/ press_ArrowUp \/ press_Home \/ press_End) => open' = open]_vars

withoutLoopTheArrowsStopAtTheEnds ==
  [][~loop => /\ (press_ArrowDown => focused' >= focused)
              /\ (press_ArrowUp => focused' <= focused)]_vars

aPressFocusesItsControl ==
  [][\A control \in 0..2 : PressControl(control) => focused' = control]_vars
====
