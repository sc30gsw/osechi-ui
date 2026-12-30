---- MODULE DataGridRowFocus ----
EXTENDS Integers

Rows == 1..4
None == 0

VARIABLES shown, held, focus, tabStop
vars == <<shown, held, focus, tabStop>>

Smallest(rows) == CHOOSE row \in rows : \A other \in rows : row <= other
Largest(rows) == CHOOSE row \in rows : \A other \in rows : row >= other
SmallestOr(rows, otherwise) == IF rows = {} THEN otherwise ELSE Smallest(rows)
LargestOr(rows, otherwise) == IF rows = {} THEN otherwise ELSE Largest(rows)

StopOf(rows, last) == IF last \in rows THEN last ELSE SmallestOr(rows, None)

Below(row) == SmallestOr({other \in shown : other > row}, row)
Above(row) == LargestOr({other \in shown : other < row}, row)

Init ==
  /\ shown \in SUBSET Rows
  /\ held = None
  /\ focus = None
  /\ tabStop = StopOf(shown, None)

FocusGoesTo(row) ==
  /\ focus' = row
  /\ held' = row
  /\ tabStop' = StopOf(shown, row)
  /\ UNCHANGED shown

press_ArrowDown == focus # None /\ FocusGoesTo(Below(focus))
press_ArrowUp == focus # None /\ FocusGoesTo(Above(focus))
press_Home == focus # None /\ FocusGoesTo(Smallest(shown))
press_End == focus # None /\ FocusGoesTo(Largest(shown))
press_Escape == focus # None /\ focus' = None /\ UNCHANGED <<shown, held, tabStop>>

FocusOn(row) == row \in shown /\ row # focus /\ FocusGoesTo(row)
focusOn_1 == FocusOn(1) /\ TRUE
focusOn_2 == FocusOn(2) /\ TRUE
focusOn_3 == FocusOn(3) /\ TRUE
focusOn_4 == FocusOn(4) /\ TRUE

Show(rows) ==
  /\ shown' = rows
  /\ focus' = IF focus \in rows THEN focus ELSE None
  /\ tabStop' = StopOf(rows, held)
  /\ UNCHANGED held

Switch(row) == Show(IF row \in shown THEN shown \ {row} ELSE shown \cup {row})
switch_1 == Switch(1) /\ TRUE
switch_2 == Switch(2) /\ TRUE
switch_3 == Switch(3) /\ TRUE
switch_4 == Switch(4) /\ TRUE
turnPage == Show(Rows \ shown) /\ TRUE

move == press_ArrowDown \/ press_ArrowUp \/ press_Home \/ press_End
focusOn == focusOn_1 \/ focusOn_2 \/ focusOn_3 \/ focusOn_4
switch == switch_1 \/ switch_2 \/ switch_3 \/ switch_4

Next == move \/ press_Escape \/ focusOn \/ switch \/ turnPage

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ shown \subseteq Rows
  /\ {held, focus, tabStop} \subseteq Rows \cup {None}

aGridWithRowsHasATabStop == IF shown = {} THEN tabStop = None ELSE tabStop \in shown

theRowWithFocusIsTheTabStop == focus # None => tabStop = focus

aKeyKeepsFocusInTheRows == [][move => focus' \in shown]_vars

focusLeavesOnlyWithEscapeOrItsRow ==
  [][(focus # None /\ focus' = None) => (press_Escape \/ focus \notin shown')]_vars

tabGoesBackToTheRowThatHadFocus ==
  [][(press_Escape \/ switch \/ turnPage) /\ held \in shown' => tabStop' = held]_vars
====
