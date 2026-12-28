---- MODULE SplitterPanes ----
EXTENDS Integers, Sequences

Panes == 1..3
Handles == 1..2
Total == 6
Deltas == {-6, -2, -1, 1, 2, 6}

Pane(size, min, max, collapsible, threshold) ==
  [size |-> size, min |-> min, max |-> max, collapsible |-> collapsible, threshold |-> threshold]

Lists == <<
  <<Pane(2, 1, 6, TRUE, 1), Pane(2, 1, 6, FALSE, 1), Pane(2, 1, 6, TRUE, 1)>>,
  <<Pane(2, 1, 6, TRUE, 2), Pane(3, 1, 6, TRUE, 2), Pane(1, 0, 3, FALSE, 0)>>,
  <<Pane(0, 2, 6, TRUE, 2), Pane(4, 3, 6, FALSE, 3), Pane(2, 2, 6, TRUE, 2)>>
>>

VARIABLES list, sharing, sizes, before, takers, told
vars == <<list, sharing, sizes, before, takers, told>>

panes == Lists[list]
defaults(l) == [i \in Panes |-> Lists[l][i].size]

Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a > b THEN a ELSE b
Clamp(value, low, high) == Min(Max(value, low), high)

Init ==
  /\ list \in 1..3
  /\ sharing \in {"neighbours", "nearest"}
  /\ sizes = defaults(list)
  /\ before = defaults(list)
  /\ takers = [i \in Panes |-> <<>>]
  /\ told = <<>>

IsShut(i) == panes[i].collapsible /\ sizes[i] = 0

OrderFrom(i) == IF i = 1 THEN <<2, 3>> ELSE IF i = 2 THEN <<1, 3>> ELSE <<2, 1>>

FirstOf(order, i) ==
  order \o SelectSeq(OrderFrom(i), LAMBDA j : \A k \in 1..Len(order) : order[k] # j)

RECURSIVE Poured(_, _, _, _)
Poured(base, order, room, amount) ==
  IF order = <<>> THEN base
  ELSE LET part == Min(amount, room[Head(order)])
       IN Poured([base EXCEPT ![Head(order)] = @ + part], Tail(order), room, amount - part)

RECURSIVE Drawn(_, _, _, _)
Drawn(base, order, room, amount) ==
  IF order = <<>> THEN base
  ELSE LET part == Min(amount, room[Head(order)])
       IN Drawn([base EXCEPT ![Head(order)] = @ - part], Tail(order), room, amount - part)

RoomToGrow == [i \in Panes |-> IF IsShut(i) THEN 0 ELSE Max(0, panes[i].max - sizes[i])]
RoomToGive == [i \in Panes |-> Max(0, sizes[i] - panes[i].min)]
SumOf(f) == f[1] + f[2] + f[3]

CanEmpty(i) == SumOf([RoomToGrow EXCEPT ![i] = 0]) >= sizes[i]

Emptied(i, first) ==
  Poured([sizes EXCEPT ![i] = 0], FirstOf(first, i), RoomToGrow, sizes[i])

StaysShutAt(i, to) ==
  IsShut(i) /\ (IF to <= 0 THEN sharing = "neighbours" ELSE to < panes[i].threshold)

StaysShut(h, delta) ==
  StaysShutAt(h, sizes[h] + delta) \/ StaysShutAt(h + 1, sizes[h + 1] - delta)

Snaps(i, to) ==
  /\ panes[i].collapsible
  /\ to < sizes[i]
  /\ to < panes[i].threshold

BetweenNeighbours(h, delta) ==
  LET both == sizes[h] + sizes[h + 1]
      first == Clamp(sizes[h] + delta,
                     Max(panes[h].min, both - panes[h + 1].max),
                     Min(panes[h].max, both - panes[h + 1].min))
  IN IF both < panes[h].min + panes[h + 1].min
       THEN sizes
       ELSE [sizes EXCEPT ![h] = first, ![h + 1] = both - first]

Grower(h, delta) == IF delta > 0 THEN h ELSE h + 1
Giver(h, delta) == IF delta > 0 THEN h + 1 ELSE h
Distance(delta) == Max(delta, -delta)

Behind(h, delta) ==
  IF delta > 0 THEN (IF h = 1 THEN <<2, 3>> ELSE <<3>>)
               ELSE (IF h = 1 THEN <<1>> ELSE <<2, 1>>)

FromNearest(base, h, delta) ==
  LET grower == Grower(h, delta)
      room == [i \in Panes |-> Max(0, base[i] - panes[i].min)]
      wanted == Max(0, Min(Max(Distance(delta), panes[grower].min - base[grower]),
                           panes[grower].max - base[grower]))
      left == Drawn(base, Behind(h, delta), room, wanted)
      grown == base[grower] + SumOf(base) - SumOf(left)
  IN IF grown < panes[grower].min THEN base ELSE [left EXCEPT ![grower] = grown]

Slid(h, delta) ==
  IF sharing = "nearest" THEN FromNearest(sizes, h, delta) ELSE BetweenNeighbours(h, delta)

HoldsBoth(i, j) == sizes[i] + sizes[j] <= panes[j].max

ShutAndBorrowed(h, delta, i, j) ==
  LET shut == [sizes EXCEPT ![i] = 0, ![j] = @ + sizes[i]]
      left == Distance(delta) - sizes[i]
      next == IF left > 0 THEN FromNearest(shut, h, IF delta > 0 THEN left ELSE -left) ELSE shut
  IN IF next[j] < panes[j].min THEN Slid(h, delta) ELSE next

ShutBeside(h, delta, i, j) ==
  IF sharing = "nearest" /\ HoldsBoth(i, j) THEN ShutAndBorrowed(h, delta, i, j)
  ELSE IF CanEmpty(i) THEN Emptied(i, <<j>>)
  ELSE Slid(h, delta)

Moved(h, delta) ==
  IF StaysShut(h, delta) THEN sizes
  ELSE IF Snaps(h, sizes[h] + delta) THEN ShutBeside(h, delta, h, h + 1)
  ELSE IF Snaps(h + 1, sizes[h + 1] - delta) THEN ShutBeside(h, delta, h + 1, h)
  ELSE Slid(h, delta)

ShutIn(next, i) == panes[i].collapsible /\ next[i] = 0
Shuts(next, i) == ShutIn(next, i) /\ ~IsShut(i)

Told(next) ==
  SelectSeq([i \in Panes |-> <<i, ShutIn(next, i)>>], LAMBDA t : t[2] # IsShut(t[1]))

Take(next) ==
  /\ sizes' = next
  /\ told' = Told(next)
  /\ before' = [i \in Panes |->
                  IF ~ShutIn(next, i) THEN panes[i].size
                  ELSE IF Shuts(next, i) THEN sizes[i] ELSE before[i]]
  /\ takers' = [i \in Panes |->
                  IF ~ShutIn(next, i) THEN <<>>
                  ELSE IF Shuts(next, i)
                    THEN SelectSeq(<<1, 2, 3>>, LAMBDA j : next[j] > sizes[j])
                    ELSE takers[i]]
  /\ UNCHANGED <<list, sharing>>

resize(h, delta) == h \in Handles /\ Take(Moved(h, delta))

AtEnd(h, end) ==
  LET all == IF end = "last" THEN Total ELSE -Total
      next == IF StaysShut(h, all) THEN sizes ELSE Slid(h, all)
      isTowardsEnd == IF end = "last" THEN next[h] > sizes[h] ELSE next[h] < sizes[h]
  IN IF isTowardsEnd THEN next ELSE sizes

toEnd(h, end) == h \in Handles /\ end \in {"first", "last"} /\ Take(AtEnd(h, end))

Both(h) == sizes[h] + sizes[h + 1]
Defaults(h) == panes[h].size + panes[h + 1].size
HasWholeShare(h) == (Both(h) * panes[h].size) % Defaults(h) = 0

Reset(h) ==
  IF Both(h) > panes[h].max + panes[h + 1].max THEN sizes
  ELSE BetweenNeighbours(h, (Both(h) * panes[h].size) \div Defaults(h) - sizes[h])

reset(h) == h \in Handles /\ HasWholeShare(h) /\ Take(Reset(h))

fit == told' = <<>> /\ UNCHANGED <<list, sharing, sizes, before, takers>>

collapse(i) ==
  i \in Panes /\ Take(IF panes[i].collapsible /\ sizes[i] # 0 /\ CanEmpty(i)
                        THEN Emptied(i, <<>>) ELSE sizes)

Expanded(i) ==
  LET wanted == Clamp(IF before[i] > 0 THEN before[i] ELSE panes[i].size,
                      panes[i].min, panes[i].max)
      left == Drawn(sizes, FirstOf(takers[i], i), RoomToGive, wanted)
      size == SumOf(sizes) - SumOf(left)
  IN IF size = 0 \/ size < panes[i].min THEN sizes ELSE [left EXCEPT ![i] = size]

expand(i) == i \in Panes /\ Take(IF IsShut(i) THEN Expanded(i) ELSE sizes)

Next ==
  \/ \E h \in Handles, delta \in Deltas : resize(h, delta)
  \/ \E h \in Handles, end \in {"first", "last"} : toEnd(h, end)
  \/ \E h \in Handles : reset(h)
  \/ fit
  \/ \E i \in Panes : collapse(i)
  \/ \E i \in Panes : expand(i)

Spec == Init /\ [][Next]_vars

theContainerStaysFull == SumOf(sizes) = Total

noPaneIsNegative == \A i \in Panes : sizes[i] >= 0

noPaneGoesPastItsMax == \A i \in Panes : sizes[i] <= panes[i].max

noOpenPaneIsUnderItsMin ==
  \A i \in Panes : IsShut(i) \/ sizes[i] >= panes[i].min

toldIsTrue == \A k \in 1..Len(told) : IsShut(told[k][1]) = told[k][2]

everyPaneThatShutsOrOpensIsTold ==
  [][\A i \in Panes : (IsShut(i) # IsShut(i)')
       => \E k \in 1..Len(told') : told'[k] = <<i, IsShut(i)'>>]_vars

aPaneAskedForAllItsSpaceShuts ==
  [][\A h \in Handles, delta \in Deltas :
       LET giver == Giver(h, delta)
       IN (/\ resize(h, delta)
           /\ panes[giver].collapsible
           /\ sizes[giver] > 0
           /\ sizes[giver] <= Distance(delta)
           /\ sizes[giver] - Distance(delta) < panes[giver].threshold
           /\ CanEmpty(giver)
           /\ ~StaysShut(h, delta))
            => sizes'[giver] = 0]_vars

aShutPaneBesideAHandleThatHardlyMovesStaysShut ==
  [][\A h \in Handles, delta \in Deltas :
       (resize(h, delta) /\ StaysShut(h, delta)) => UNCHANGED sizes]_vars

anExpandGivesBackWhatAPaneHeld ==
  [][\A i, j \in Panes :
       (/\ i # j
        /\ Shuts(sizes', i)
        /\ takers'[i] = <<j>>
        /\ sizes[i] \in panes[i].min..panes[i].max
        /\ sizes[j] >= panes[j].min
        /\ \A k \in Panes \ {i, j} : sizes'[k] = sizes[k])
          => Expanded(i)' = sizes]_vars

aShutPaneOpensOnlyWithSpaceThatOthersGive ==
  [][\A i, j \in Panes :
       (i # j /\ IsShut(i) /\ sizes'[i] > 0) => sizes'[j] <= sizes[j]]_vars
====
