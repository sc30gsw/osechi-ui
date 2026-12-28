---- MODULE DataGridRowSelection ----
EXTENDS Integers, Sequences

Rows == {1, 2, 3, 4}
None == 0
Orders == {<<1, 2, 3, 4>>, <<4, 2, 1, 3>>, <<1, 3, 4>>}
Choices == {Rows, Rows \ {2}}

VARIABLES order, selectable, several, selected, anchor
vars == <<order, selectable, several, selected, anchor>>

Shown == {order[at] : at \in DOMAIN order}
PlaceOf(row) == CHOOSE at \in DOMAIN order : order[at] = row
LastOf(rows) == IF rows = {} THEN None ELSE CHOOSE row \in rows : \A other \in rows : row >= other

StartOfRange == IF anchor \in Shown THEN anchor ELSE LastOf(selected \cap Shown)

Between(one, other) ==
  {row \in Shown :
    \/ PlaceOf(one) <= PlaceOf(row) /\ PlaceOf(row) <= PlaceOf(other)
    \/ PlaceOf(other) <= PlaceOf(row) /\ PlaceOf(row) <= PlaceOf(one)}

With(rows, on) == IF on THEN selected \cup rows ELSE selected \ rows

Init ==
  /\ order = <<1, 2, 3, 4>>
  /\ selectable \in Choices
  /\ several \in BOOLEAN
  /\ selected = {}
  /\ anchor = None

CanPress(row) == row \in Shown \cap selectable

Press(row) ==
  /\ CanPress(row)
  /\ several \/ row \notin selected
  /\ selected' = IF several THEN With({row}, row \notin selected) ELSE {row}
  /\ anchor' = row
  /\ UNCHANGED <<order, selectable, several>>

PressWithShift(row) ==
  /\ CanPress(row)
  /\ several
  /\ LET start == IF StartOfRange = None THEN row ELSE StartOfRange IN
       /\ selected' = With(Between(start, row) \cap selectable, row \notin selected)
       /\ anchor' = start
  /\ UNCHANGED <<order, selectable, several>>

ClickRow(row) ==
  /\ CanPress(row)
  /\ selected' = {row}
  /\ anchor' = row
  /\ UNCHANGED <<order, selectable, several>>

press_1 == Press(1) /\ TRUE
press_2 == Press(2) /\ TRUE
press_3 == Press(3) /\ TRUE
press_4 == Press(4) /\ TRUE
shiftPress_1 == PressWithShift(1) /\ TRUE
shiftPress_2 == PressWithShift(2) /\ TRUE
shiftPress_3 == PressWithShift(3) /\ TRUE
shiftPress_4 == PressWithShift(4) /\ TRUE
clickRow_1 == ClickRow(1) /\ TRUE
clickRow_2 == ClickRow(2) /\ TRUE
clickRow_3 == ClickRow(3) /\ TRUE
clickRow_4 == ClickRow(4) /\ TRUE

pressAll ==
  /\ several
  /\ selected' = With(Shown \cap selectable, ~(Shown \cap selectable \subseteq selected))
  /\ anchor' = None
  /\ UNCHANGED <<order, selectable, several>>

Show(next) ==
  /\ order' = next
  /\ order # next
  /\ UNCHANGED <<selectable, several, selected, anchor>>

show_1234 == Show(<<1, 2, 3, 4>>) /\ TRUE
show_4213 == Show(<<4, 2, 1, 3>>) /\ TRUE
show_134 == Show(<<1, 3, 4>>) /\ TRUE

press == press_1 \/ press_2 \/ press_3 \/ press_4
shiftPress == shiftPress_1 \/ shiftPress_2 \/ shiftPress_3 \/ shiftPress_4
clickRow == clickRow_1 \/ clickRow_2 \/ clickRow_3 \/ clickRow_4
show == show_1234 \/ show_4213 \/ show_134

Next == press \/ shiftPress \/ clickRow \/ pressAll \/ show

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ order \in Orders
  /\ selectable \in Choices
  /\ selected \subseteq Rows
  /\ anchor \in Rows \cup {None}

aRowThatCannotBeSelectedNeverIs == selected \subseteq selectable

oneRowAtMostWithoutSeveral == ~several => \A one, other \in selected : one = other

aClickLeavesOneRow == [][clickRow => \E row \in Rows : selected' = {row}]_vars

aRangeLeavesTheRowsOutsideIt ==
  [][shiftPress =>
       \A row \in Rows :
         (row \in selected) # (row \in selected') =>
           \/ row = anchor'
           \/ \E pressed \in Shown : row \in Between(anchor', pressed)]_vars

aRangeKeepsItsStart == [][shiftPress /\ anchor \in Shown => anchor' = anchor]_vars

showingOtherRowsKeepsTheSelection == [][show => selected' = selected]_vars
====
