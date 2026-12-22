---- MODULE ControlledTabs ----
EXTENDS RovingSpec

VARIABLES size, loop, follows, refused, deselects, value, focused, asked
vars == <<size, loop, follows, refused, deselects, value, focused, asked>>

List == [size |-> size, disabled |-> {}, vertical |-> FALSE, rightToLeft |-> FALSE,
         loop |-> loop, selectsOnMove |-> TRUE, deselects |-> deselects]

Init ==
  /\ size \in 2..4
  /\ loop \in BOOLEAN
  /\ follows \in BOOLEAN
  /\ refused \in {Null} \cup (0..(size - 1))
  /\ deselects \in BOOLEAN
  /\ value \in {Null} \cup (0..(size - 1))
  /\ focused = Null
  /\ asked = Undefined

ReachesTheApp(request) == request # Null \/ List.deselects

Ask(request) == asked' = IF request # value /\ ReachesTheApp(request) THEN request ELSE asked

PressOn(tab) == IF tab # refused THEN Ask(tab) ELSE UNCHANGED asked

Click(tab) ==
  /\ asked = Undefined
  /\ IsEnabled(List, tab)
  /\ focused' = tab
  /\ PressOn(tab)
  /\ UNCHANGED <<size, loop, follows, refused, deselects, value>>

Press(key) ==
  /\ asked = Undefined
  /\ focused # Null
  /\ IF IsPress(key)
       THEN /\ PressOn(focused)
            /\ UNCHANGED focused
       ELSE LET to == DestinationOf(List, focused, key)
            IN  /\ ~IsAcross(List, key)
                /\ focused' = to
                /\ Ask(RequestOfKey(List, value, focused, to, key))
  /\ UNCHANGED <<size, loop, follows, refused, deselects, value>>

appSelectsNone ==
  /\ asked = Undefined
  /\ follows
  /\ value # Null
  /\ value' = Null
  /\ focused' = Null
  /\ UNCHANGED <<size, loop, follows, refused, deselects, asked>>

AgentSets(request) ==
  /\ asked = Undefined
  /\ request \in {Null} \cup (0..(size - 1))
  /\ Ask(request)
  /\ UNCHANGED <<size, loop, follows, refused, deselects, value, focused>>

appHearsTheRequest ==
  /\ asked # Undefined
  /\ IF follows
       THEN /\ value' = asked
       ELSE UNCHANGED value
  /\ asked' = Undefined
  /\ UNCHANGED <<size, loop, follows, refused, deselects, focused>>

click_0 == Click(0) /\ TRUE
click_1 == Click(1) /\ TRUE
click_2 == Click(2) /\ TRUE
click_3 == Click(3) /\ TRUE
press_ArrowLeft == Press("ArrowLeft") /\ TRUE
press_ArrowRight == Press("ArrowRight") /\ TRUE
press_ArrowUp == Press("ArrowUp") /\ TRUE
press_ArrowDown == Press("ArrowDown") /\ TRUE
press_Home == Press("Home") /\ TRUE
press_End == Press("End") /\ TRUE
press_Enter == Press("Enter") /\ TRUE
press_Space == Press("Space") /\ TRUE
agent_none == AgentSets(Null) /\ TRUE
agent_0 == AgentSets(0) /\ TRUE
agent_1 == AgentSets(1) /\ TRUE
agent_2 == AgentSets(2) /\ TRUE
agent_3 == AgentSets(3) /\ TRUE

Next ==
  \/ click_0 \/ click_1 \/ click_2 \/ click_3
  \/ press_ArrowLeft \/ press_ArrowRight \/ press_ArrowUp \/ press_ArrowDown
  \/ press_Home \/ press_End \/ press_Enter \/ press_Space
  \/ agent_none \/ agent_0 \/ agent_1 \/ agent_2 \/ agent_3
  \/ appSelectsNone
  \/ appHearsTheRequest

Spec == Init /\ [][Next]_vars /\ WF_vars(appHearsTheRequest)

focusRestsOnATabOfTheList == focused = Null \/ IsEnabled(List, focused)

theValueIsATabOfTheList == value = Null \/ IsEnabled(List, value)

aListThatKeepsATabNeverAsksForNone == List.deselects \/ asked # Null

aHeldListKeepsItsValue == [][follows \/ value' = value]_vars

theValueChangesOnlyAsTheAppDecides ==
  [][value' = value
     \/ (asked # Undefined /\ value' = asked)
     \/ (value' = Null /\ focused' = Null /\ asked = Undefined)]_vars

aRefusedTabAsksForNothing ==
  [][\A tab \in 0..(size - 1) :
       tab = refused =>
         /\ ~(Click(tab) /\ asked' # asked)
         /\ ~(\E key \in Keys : IsPress(key) /\ focused = tab /\ Press(key) /\ asked' # asked)]_vars

aKeyAsksAgainForATabTheAppDoesNotHold ==
  asked # Undefined \/ focused = Null \/
    \A key \in Moves :
      LET to == DestinationOf(List, focused, key)
      IN  IsAcross(List, key) \/ value = to \/ ENABLED (Press(key) /\ asked' = to)

theAppHearsEveryRequest == (asked # Undefined) ~> (asked = Undefined)
====
