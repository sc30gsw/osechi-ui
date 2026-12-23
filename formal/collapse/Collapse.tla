---- MODULE Collapse ----

VARIABLES expanded, moving, shown, waits, kept, content, onPage, heard
vars == <<expanded, moving, shown, waits, kept, content, onPage, heard>>

Waits == {"current", "stale"}

HoldsContent(keep, open, held) == keep \/ open \/ held

Init ==
  /\ expanded \in BOOLEAN
  /\ moving = FALSE
  /\ shown = expanded
  /\ waits = {}
  /\ kept \in BOOLEAN
  /\ content = HoldsContent(kept, expanded, expanded)
  /\ onPage = TRUE
  /\ heard = "nothing"

change ==
  /\ onPage
  /\ expanded' = ~expanded
  /\ moving' = TRUE
  /\ shown' = TRUE
  /\ waits' = IF waits = {} THEN {} ELSE {"stale"}
  /\ content' = TRUE
  /\ heard' = "start"
  /\ UNCHANGED <<kept, onPage>>

settle ==
  /\ onPage
  /\ moving
  /\ "current" \notin waits
  /\ shown' = expanded
  /\ waits' = waits \union {"current"}
  /\ content' = HoldsContent(kept, expanded, expanded)
  /\ UNCHANGED <<expanded, moving, kept, onPage, heard>>

finish ==
  /\ "current" \in waits
  /\ waits' = waits \ {"current"}
  /\ moving' = (moving /\ ~onPage)
  /\ heard' = IF onPage THEN "end" ELSE heard
  /\ UNCHANGED <<expanded, shown, kept, content, onPage>>

finishStale ==
  /\ "stale" \in waits
  /\ waits' = waits \ {"stale"}
  /\ UNCHANGED <<expanded, moving, shown, kept, content, onPage, heard>>

switchKeep ==
  /\ onPage
  /\ kept' = ~kept
  /\ content' = HoldsContent(~kept, expanded, shown)
  /\ UNCHANGED <<expanded, moving, shown, waits, onPage, heard>>

remove ==
  /\ onPage
  /\ onPage' = FALSE
  /\ UNCHANGED <<expanded, moving, shown, waits, kept, content, heard>>

mount ==
  /\ ~onPage
  /\ waits = {}
  /\ moving' = FALSE
  /\ shown' = expanded
  /\ content' = HoldsContent(kept, expanded, expanded)
  /\ onPage' = TRUE
  /\ heard' = "nothing"
  /\ UNCHANGED <<expanded, waits, kept>>

Next == change \/ settle \/ finish \/ finishStale \/ switchKeep \/ remove \/ mount

Spec == Init /\ [][Next]_vars /\ WF_vars(settle) /\ WF_vars(finish) /\ WF_vars(finishStale)

theStateIsTyped ==
  /\ expanded \in BOOLEAN
  /\ moving \in BOOLEAN
  /\ shown \in BOOLEAN
  /\ waits \subseteq Waits
  /\ kept \in BOOLEAN
  /\ content \in BOOLEAN
  /\ onPage \in BOOLEAN
  /\ heard \in {"nothing", "start", "end"}

itMovesExactlyFromAStartToItsEnd == moving = (heard = "start")

contentStaysWhileExpandedOrShown == (expanded \/ shown) => content

contentIsGoneOnceCollapsedUnlessKept == (~shown /\ ~kept) => ~content

atRestItShowsExactlyWhatExpandedSays == ~moving => shown = expanded

everyChangeStarts == [][change => heard' = "start"]_vars

anEndComesOnlyFromTheChangeUnderWay ==
  [][(heard' = "end" /\ heard # "end") => (finish /\ ~moving')]_vars

anInterruptedChangeNeverEnds == [][finishStale => UNCHANGED <<moving, heard>>]_vars

aRemovedCollapseReportsNothing == [][(~onPage /\ ~mount) => heard' = heard]_vars

aChangeLeftAloneEnds ==
  \/ []<><<change>>_vars
  \/ [](moving /\ onPage => <>(~moving \/ ~onPage))
====
