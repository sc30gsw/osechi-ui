---- MODULE TreeKeys ----
EXTENDS Integers, FiniteSets

None == 0
Nodes == 1..4
Level == <<1, 2, 3, 1>>
Parent == <<0, 1, 2, 0>>
Branches == {1, 2}

VARIABLES multiple, expanded, selected, anchor, focused
vars == <<multiple, expanded, selected, anchor, focused>>

RECURSIVE Above(_)
Above(node) == IF Parent[node] = None THEN {} ELSE {Parent[node]} \cup Above(Parent[node])
ShownIn(open) == {node \in Nodes : Above(node) \subseteq open}
Shown == ShownIn(expanded)
Least(set) == CHOOSE node \in set : \A other \in set : node <= other
Greatest(set) == CHOOSE node \in set : \A other \in set : node >= other

After(node) == {other \in Shown : other > node}
Before(node) == {other \in Shown : other < node}
Next1(node) == IF After(node) = {} THEN node ELSE Least(After(node))
Previous(node) == IF Before(node) = {} THEN node ELSE Greatest(Before(node))

Init ==
  /\ multiple \in BOOLEAN
  /\ expanded = {}
  /\ selected = {}
  /\ anchor = None
  /\ focused = 1

Toggled(node) == IF node \in expanded THEN expanded \ {node} ELSE expanded \cup {node}
Range(from, to) ==
  {node \in Shown : (from <= node /\ node <= to) \/ (to <= node /\ node <= from)}
RangeTo(node) == IF anchor \in Shown THEN Range(anchor, node) ELSE {node}

Selects(node) ==
  /\ selected' = IF multiple THEN selected \cup {node} ELSE {node}
  /\ anchor' = node

Activates(node) ==
  /\ expanded' = IF node \in Branches THEN Toggled(node) ELSE expanded
  /\ Selects(node)
  /\ focused' = node
  /\ UNCHANGED multiple

Moves(node) == focused' = node /\ UNCHANGED <<multiple, expanded, selected, anchor>>

Click(node) == node \in Shown /\ Activates(node)

ShiftClick(node) ==
  /\ node \in Shown
  /\ IF multiple /\ anchor # None
     THEN /\ selected' = RangeTo(node)
          /\ focused' = node
          /\ UNCHANGED <<multiple, expanded, anchor>>
     ELSE Activates(node)

ShiftMoves(node) ==
  /\ focused' = node
  /\ selected' = IF multiple /\ anchor # None /\ node # focused THEN RangeTo(node) ELSE selected
  /\ UNCHANGED <<multiple, expanded, anchor>>

Opens(open) == expanded' = open /\ UNCHANGED <<multiple, selected, anchor, focused>>

click_1 == Click(1) /\ TRUE
click_2 == Click(2) /\ TRUE
click_3 == Click(3) /\ TRUE
click_4 == Click(4) /\ TRUE
shiftClick_1 == ShiftClick(1) /\ TRUE
shiftClick_2 == ShiftClick(2) /\ TRUE
shiftClick_3 == ShiftClick(3) /\ TRUE
shiftClick_4 == ShiftClick(4) /\ TRUE
press_ArrowDown == Moves(Next1(focused)) /\ TRUE
press_ArrowUp == Moves(Previous(focused)) /\ TRUE
press_Home == Moves(Least(Shown)) /\ TRUE
press_End == Moves(Greatest(Shown)) /\ TRUE
shiftPress_ArrowDown == ShiftMoves(Next1(focused)) /\ TRUE
shiftPress_ArrowUp == ShiftMoves(Previous(focused)) /\ TRUE
press_Enter == Activates(focused) /\ TRUE
press_Space ==
  Opens(IF focused \in Branches THEN Toggled(focused) ELSE expanded) /\ TRUE

press_ArrowRight ==
  IF focused \in Branches /\ focused \notin expanded
  THEN Opens(expanded \cup {focused})
  ELSE Moves(IF focused \in Branches THEN Next1(focused) ELSE focused)

press_ArrowLeft ==
  IF focused \in Branches /\ focused \in expanded
  THEN Opens(expanded \ {focused})
  ELSE Moves(IF Parent[focused] = None THEN focused ELSE Parent[focused])

appDeselects ==
  /\ focused \in selected
  /\ selected' = selected \ {focused}
  /\ anchor' = IF anchor = focused THEN None ELSE anchor
  /\ UNCHANGED <<multiple, expanded, focused>>

appToggles ==
  /\ IF focused \in selected
     THEN selected' = (IF multiple THEN selected \ {focused} ELSE {}) /\ anchor' = None
     ELSE Selects(focused)
  /\ UNCHANGED <<multiple, expanded, focused>>

appClears ==
  /\ selected' = {}
  /\ anchor' = None
  /\ UNCHANGED <<multiple, expanded, focused>>

movesFocusAlone ==
  press_ArrowDown \/ press_ArrowUp \/ press_Home \/ press_End

Next ==
  \/ click_1 \/ click_2 \/ click_3 \/ click_4
  \/ shiftClick_1 \/ shiftClick_2 \/ shiftClick_3 \/ shiftClick_4
  \/ press_ArrowDown \/ press_ArrowUp \/ press_ArrowRight \/ press_ArrowLeft
  \/ press_Home \/ press_End \/ press_Enter \/ press_Space
  \/ shiftPress_ArrowDown \/ shiftPress_ArrowUp
  \/ appDeselects \/ appToggles \/ appClears

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ expanded \subseteq Branches
  /\ selected \subseteq Nodes
  /\ anchor \in Nodes \cup {None}

focusRestsOnAShownNode == focused \in Shown

oneSelectedAtMostUnlessMultiple == multiple \/ Cardinality(selected) <= 1

anArrowRightThenLeftComesBack ==
  \A node \in Shown \cap Branches :
    node \in expanded => (Parent[Next1(node)] = node)

anArrowKeyAloneNeverSelects ==
  [][(movesFocusAlone \/ press_ArrowRight \/ press_ArrowLeft \/ press_Space)
     => selected' = selected]_vars

aRangeKeepsItsAnchor ==
  [][(shiftPress_ArrowDown \/ shiftPress_ArrowUp) => anchor' = anchor]_vars

aRangeHoldsTheNodeItReaches ==
  [][((shiftPress_ArrowDown \/ shiftPress_ArrowUp) /\ focused' # focused
      /\ multiple /\ anchor # None) => focused' \in selected']_vars

homeReachesTheFirstNode == [][press_Home => focused' = 1]_vars
====
