---- MODULE RovingSpec ----
EXTENDS Integers, FiniteSets

CONSTANTS Null, Undefined

Keys == {"ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", "Space"}
Moves == Keys \ {"Enter", "Space"}

IsPress(key) == key \in {"Enter", "Space"}

IsEnabled(list, index) == index >= 0 /\ index < list.size /\ index \notin list.disabled

RECURSIVE EnabledFrom(_, _, _)
EnabledFrom(list, index, by) ==
  IF index < 0 \/ index >= list.size THEN -1
  ELSE IF IsEnabled(list, index) THEN index
  ELSE EnabledFrom(list, index + by, by)

FirstEnabled(list) == EnabledFrom(list, 0, 1)
LastEnabled(list) == EnabledFrom(list, list.size - 1, -1)

ForwardKey(list) ==
  IF list.vertical THEN "ArrowDown" ELSE IF list.rightToLeft THEN "ArrowLeft" ELSE "ArrowRight"

BackwardKey(list) ==
  IF list.vertical THEN "ArrowUp" ELSE IF list.rightToLeft THEN "ArrowRight" ELSE "ArrowLeft"

IsAcross(list, key) ==
  IF list.vertical THEN key \in {"ArrowLeft", "ArrowRight"} ELSE key \in {"ArrowUp", "ArrowDown"}

RECURSIVE Walk(_, _, _, _)
Walk(list, from, by, walked) ==
  IF walked >= list.size THEN from
  ELSE LET reached == from + walked * by
           index == IF list.loop THEN (reached + list.size) % list.size ELSE reached
       IN  IF index < 0 \/ index >= list.size THEN from
           ELSE IF IsEnabled(list, index) THEN index
           ELSE Walk(list, from, by, walked + 1)

DestinationOf(list, from, key) ==
  IF key = "Home" THEN FirstEnabled(list)
  ELSE IF key = "End" THEN LastEnabled(list)
  ELSE IF key = ForwardKey(list) THEN Walk(list, from, 1, 1)
  ELSE IF key = BackwardKey(list) THEN Walk(list, from, -1, 1)
  ELSE from

AfterClick(list, state, tab) ==
  [selected |-> IF list.deselects /\ state.selected = tab THEN Null ELSE tab, focused |-> tab]

RequestOfKey(list, selected, from, to, key) ==
  IF list.deselects /\ to = from /\ selected = from /\ key \notin {"Home", "End"} THEN Null ELSE to

AfterKey(list, state, key) ==
  IF state.focused = Null THEN state
  ELSE IF IsPress(key) THEN AfterClick(list, state, state.focused)
  ELSE LET to == DestinationOf(list, state.focused, key)
       IN  [selected |-> IF list.selectsOnMove /\ ~IsAcross(list, key)
                         THEN RequestOfKey(list, state.selected, state.focused, to, key)
                         ELSE state.selected,
            focused |-> to]

TabStopOf(list, state) ==
  IF state.focused # Null THEN state.focused
  ELSE IF state.selected # Null THEN state.selected
  ELSE FirstEnabled(list)

TabLeavesForThePanel(state) == state.focused # Null /\ state.selected # Null

ShiftTabReturnsTo(list, state) ==
  TabStopOf(list, [selected |-> state.selected, focused |-> Null])
====
