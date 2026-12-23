---- MODULE Direction ----

Directions == {"ltr", "rtl"}
Pages == Directions \cup {"none", "auto"}

VARIABLES page, held, detects, mounted, waiting, switched
vars == <<page, held, detects, mounted, waiting, switched>>

Init ==
  /\ page \in Pages
  /\ held \in Directions
  /\ detects \in BOOLEAN
  /\ mounted = FALSE
  /\ waiting = FALSE
  /\ switched = FALSE

Observes == mounted /\ detects

Read == IF page \in Directions THEN page ELSE held

Other(direction) == IF direction = "ltr" THEN "rtl" ELSE "ltr"

mount ==
  /\ ~mounted
  /\ mounted' = TRUE
  /\ held' = IF detects THEN Read ELSE held
  /\ UNCHANGED <<page, detects, waiting, switched>>

Write(value) ==
  /\ page # value
  /\ page' = value
  /\ waiting' = (waiting \/ Observes)
  /\ UNCHANGED <<held, detects, mounted, switched>>

look ==
  /\ waiting
  /\ waiting' = FALSE
  /\ held' = Read
  /\ UNCHANGED <<page, detects, mounted, switched>>

Set(direction) ==
  /\ mounted
  /\ held' = direction
  /\ page' = direction
  /\ waiting' = (waiting \/ (Observes /\ page # direction))
  /\ UNCHANGED <<detects, mounted, switched>>

write_none == Write("none") /\ TRUE
write_ltr == Write("ltr") /\ TRUE
write_rtl == Write("rtl") /\ TRUE
write_auto == Write("auto") /\ TRUE

set_ltr == Set("ltr") /\ TRUE
set_rtl == Set("rtl") /\ TRUE

toggle == Set(Other(held)) /\ TRUE

detectOn ==
  /\ mounted
  /\ ~detects
  /\ detects' = TRUE
  /\ switched' = TRUE
  /\ UNCHANGED <<page, held, mounted, waiting>>

detectOff ==
  /\ mounted
  /\ detects
  /\ detects' = FALSE
  /\ switched' = TRUE
  /\ waiting' = FALSE
  /\ UNCHANGED <<page, held, mounted>>

write == write_none \/ write_ltr \/ write_rtl \/ write_auto

set == set_ltr \/ set_rtl

Next == mount \/ write \/ look \/ set \/ toggle \/ detectOn \/ detectOff

Spec == Init /\ [][Next]_vars /\ WF_vars(look)

everyStateIsKnown ==
  /\ page \in Pages
  /\ held \in Directions
  /\ {detects, mounted, waiting, switched} \subseteq BOOLEAN

onlyAProviderThatObservesWaits == waiting => Observes

aProviderThatAlwaysDetectsHoldsThePagesDirection ==
  (Observes /\ ~switched /\ ~waiting /\ page \in Directions) => held = page

aReadNeverWritesThePage ==
  [][(mount \/ look) => page' = page]_vars

aValueThatIsNoDirectionLeavesTheHeldOne ==
  [][((mount \/ look) /\ page \notin Directions) => held' = held]_vars

aProviderThatDoesNotDetectChangesOnlyByItsControls ==
  [][(~detects /\ held' # held) => (set \/ toggle)]_vars

aControlWritesThePage ==
  [][(set \/ toggle) => (page' = held')]_vars

aToggleGivesTheOtherDirection ==
  [][toggle => held' = Other(held)]_vars

aWaitingLookAlwaysComes == waiting ~> ~waiting
====
