---- MODULE RovingList ----
EXTENDS RovingSpec

VARIABLES size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects,
          selected, focused, inPanel, last
vars == <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects,
          selected, focused, inPanel, last>>

List == [size |-> size, disabled |-> disabled, vertical |-> vertical,
         rightToLeft |-> rightToLeft, loop |-> loop, selectsOnMove |-> selectsOnMove,
         deselects |-> deselects]
Selection == [selected |-> selected, focused |-> focused]

Init ==
  /\ size \in 2..4
  /\ disabled \in SUBSET (0..(size - 1))
  /\ \E tab \in 0..(size - 1) : tab \notin disabled
  /\ vertical \in BOOLEAN
  /\ rightToLeft \in BOOLEAN
  /\ loop \in BOOLEAN
  /\ selectsOnMove \in BOOLEAN
  /\ deselects \in BOOLEAN
  /\ selected \in {Null} \cup {tab \in 0..(size - 1) : tab \notin disabled}
  /\ focused = Null
  /\ inPanel = FALSE
  /\ last = "none"

Become(next, action) ==
  /\ selected' = next.selected
  /\ focused' = next.focused
  /\ inPanel' = FALSE
  /\ last' = action
  /\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects>>

Click(tab) ==
  /\ IsEnabled(List, tab)
  /\ Become(AfterClick(List, Selection, tab), "click")

ClickDisabled(tab) ==
  /\ tab < size
  /\ tab \in disabled
  /\ last' = "clickDisabled"
  /\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects,
                 selected, focused, inPanel>>

Press(key) ==
  /\ focused # Null
  /\ Become(AfterKey(List, Selection, key), key)

PressTab ==
  /\ focused # Null
  /\ inPanel' = TabLeavesForThePanel(Selection)
  /\ focused' = Null
  /\ last' = "Tab"
  /\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects, selected>>

PressShiftTab ==
  /\ inPanel
  /\ focused' = ShiftTabReturnsTo(List, Selection)
  /\ inPanel' = FALSE
  /\ last' = "Shift+Tab"
  /\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects, selected>>

click_0 == Click(0) /\ TRUE
click_1 == Click(1) /\ TRUE
click_2 == Click(2) /\ TRUE
click_3 == Click(3) /\ TRUE
clickDisabled_0 == ClickDisabled(0) /\ TRUE
clickDisabled_1 == ClickDisabled(1) /\ TRUE
clickDisabled_2 == ClickDisabled(2) /\ TRUE
clickDisabled_3 == ClickDisabled(3) /\ TRUE
press_ArrowLeft == Press("ArrowLeft") /\ TRUE
press_ArrowRight == Press("ArrowRight") /\ TRUE
press_ArrowUp == Press("ArrowUp") /\ TRUE
press_ArrowDown == Press("ArrowDown") /\ TRUE
press_Home == Press("Home") /\ TRUE
press_End == Press("End") /\ TRUE
press_Enter == Press("Enter") /\ TRUE
press_Space == Press("Space") /\ TRUE
pressTab == PressTab /\ TRUE
pressShiftTab == PressShiftTab /\ TRUE

Next ==
  \/ click_0 \/ click_1 \/ click_2 \/ click_3
  \/ clickDisabled_0 \/ clickDisabled_1 \/ clickDisabled_2 \/ clickDisabled_3
  \/ press_ArrowLeft \/ press_ArrowRight \/ press_ArrowUp \/ press_ArrowDown
  \/ press_Home \/ press_End \/ press_Enter \/ press_Space
  \/ pressTab \/ pressShiftTab

Spec == Init /\ [][Next]_vars

focusRestsOnAnEnabledTab == focused = Null \/ IsEnabled(List, focused)

selectionRestsOnAnEnabledTab == selected = Null \/ IsEnabled(List, selected)

anArrowSelectsTheTabItFocuses ==
  ~selectsOnMove \/ focused = Null \/ selected = Null \/ selected = focused

theTabStopIsAnEnabledTab == IsEnabled(List, TabStopOf(List, Selection))

focusIsOnATabOrThePanelNotBoth == ~inPanel \/ focused = Null

tabFromATabMovesFocusToTheSelectedTabsPanel ==
  last # "Tab" \/ (focused = Null /\ inPanel = (selected # Null))

shiftTabFromThePanelMovesFocusToTheSelectedTab ==
  last # "Shift+Tab" \/ (~inPanel /\ focused = selected)

aKeyAcrossTheOrientationChangesNothing ==
  [][~(last' \in Keys /\ IsAcross(List, last')) \/ (selected' = selected /\ focused' = focused)]_vars

aKeyAlongTheListSelectsAnUnselectedTabItLeavesFocusOn ==
  [][last' \in Moves /\ selectsOnMove /\ ~IsAcross(List, last') /\ selected # focused'
       => selected' = focused']_vars

onlyAnArrowWithNoTabToMoveToDeselects ==
  [][last' \in Moves /\ selected # Null /\ selected' = Null
       => /\ deselects /\ selectsOnMove /\ last' \notin {"Home", "End"}
          /\ focused = selected /\ focused' = focused]_vars

anArrowWithNoTabToMoveToDeselectsTheSelectedTab ==
  [][(last' \in Moves \ {"Home", "End"} /\ ~IsAcross(List, last') /\ deselects /\ selectsOnMove
       /\ focused # Null /\ focused = selected /\ focused' = focused)
       => selected' = Null]_vars

enterAndSpaceKeepFocus == [][~IsPress(last') \/ focused' = focused]_vars

aClickOnADisabledTabChangesNothing ==
  [][last' # "clickDisabled" \/ (selected' = selected /\ focused' = focused)]_vars
====
