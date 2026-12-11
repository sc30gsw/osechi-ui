---- MODULE ControlledTabs ----
(* A controlled list of two to four tabs, horizontal, left to right, wrapping, with arrows
   that select, whose app hears each request in a step of its own. Restates the Tabs of
   packages/core/src/Tabs*.tsx over the SDK: where the SDK keeps its tab stop is restated
   from its roving focus, and the replay holds the page to it. *)
EXTENDS RovingSpec

VARIABLES size, follows, refused, value, focused, asked, stop
vars == <<size, follows, refused, value, focused, asked, stop>>

List == [size |-> size, disabled |-> {}, vertical |-> FALSE, rightToLeft |-> FALSE,
         loop |-> TRUE, selectsOnMove |-> TRUE, deselects |-> FALSE]

Init ==
  /\ size \in 2..4
  /\ follows \in BOOLEAN
  /\ refused \in {Null} \cup (0..(size - 1))
  /\ value \in {Null} \cup (0..(size - 1))
  /\ focused = Null
  /\ asked = Undefined
  /\ stop = IF value = Null THEN 0 ELSE value

Ask(tab) == asked' = IF tab # value THEN tab ELSE asked

PressOn(tab) == IF tab # refused THEN Ask(tab) ELSE UNCHANGED asked

Click(tab) ==
  /\ asked = Undefined
  /\ IsEnabled(List, tab)
  /\ stop' = IF tab # focused THEN (IF value = Null THEN 0 ELSE value) ELSE stop
  /\ focused' = tab
  /\ PressOn(tab)
  /\ UNCHANGED <<size, follows, refused, value>>

Press(key) ==
  /\ asked = Undefined
  /\ focused # Null
  /\ IF IsPress(key)
       THEN /\ PressOn(focused)
            /\ UNCHANGED <<focused, stop>>
       ELSE LET to == DestinationOf(List, focused, key)
            IN  /\ to # focused
                /\ focused' = to
                /\ stop' = to
                /\ Ask(to)
  /\ UNCHANGED <<size, follows, refused, value>>

appSelectsNone ==
  /\ asked = Undefined
  /\ follows
  /\ value # Null
  /\ value' = Null
  /\ focused' = Null
  /\ stop' = 0
  /\ UNCHANGED <<size, follows, refused, asked>>

appHearsTheRequest ==
  /\ asked # Undefined
  /\ IF follows
       THEN /\ value' = asked
            /\ stop' = IF focused # Null THEN focused ELSE stop
       ELSE UNCHANGED <<value, stop>>
  /\ asked' = Undefined
  /\ UNCHANGED <<size, follows, refused, focused>>

(* A wrapper that only calls Click or Press is named for them; the conjunction with TRUE
   gives it a body of its own, so the step is named for its parameter. *)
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

Next ==
  \/ click_0 \/ click_1 \/ click_2 \/ click_3
  \/ press_ArrowLeft \/ press_ArrowRight \/ press_ArrowUp \/ press_ArrowDown
  \/ press_Home \/ press_End \/ press_Enter \/ press_Space
  \/ appSelectsNone
  \/ appHearsTheRequest

Spec == Init /\ [][Next]_vars /\ WF_vars(appHearsTheRequest)

focusRestsOnATabOfTheList == focused = Null \/ IsEnabled(List, focused)

theValueIsATabOfTheList == value = Null \/ IsEnabled(List, value)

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

theAppHearsEveryRequest == (asked # Undefined) ~> (asked = Undefined)
====
