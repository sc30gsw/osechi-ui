---- MODULE HeldText ----
VARIABLES page, hears, held, shows, composing, owedNow, owedLater
vars == <<page, hears, held, shows, composing, owedNow, owedLater>>

Texts == {"a", "b"}
Values == Texts \cup {"none"}

ToShow == IF held = "none" THEN shows ELSE held

Init ==
  /\ page = "live"
  /\ hears \in {"input", "change"}
  /\ held \in Values
  /\ shows = IF held = "none" THEN "a" ELSE held
  /\ composing = FALSE
  /\ owedNow = FALSE
  /\ owedLater = FALSE

Free == page = "live" /\ ~owedNow

Type(text) ==
  /\ Free
  /\ shows # text
  /\ shows' = text
  /\ owedNow' = (hears = "input" /\ ~composing)
  /\ UNCHANGED <<page, hears, composing, owedLater>>

Take(text) ==
  /\ hears = "input"
  /\ Type(text)
  /\ held' = text

Refuse(text) ==
  /\ Type(text)
  /\ UNCHANGED held

Commit ==
  /\ Free
  /\ owedLater' = (owedLater \/ ~composing)
  /\ UNCHANGED <<page, hears, shows, composing, owedNow>>

commitTaken ==
  /\ hears = "change"
  /\ held # shows
  /\ Commit
  /\ held' = shows

commitRefused ==
  /\ Commit
  /\ UNCHANGED held

startComposing ==
  /\ Free
  /\ ~composing
  /\ composing' = TRUE
  /\ UNCHANGED <<page, hears, held, shows, owedNow, owedLater>>

endComposing ==
  /\ Free
  /\ composing
  /\ composing' = FALSE
  /\ owedLater' = (owedLater \/ hears = "input")
  /\ UNCHANGED <<page, hears, held, shows, owedNow>>

look ==
  /\ owedNow
  /\ owedNow' = FALSE
  /\ shows' = IF composing THEN shows ELSE ToShow
  /\ UNCHANGED <<page, hears, held, composing, owedLater>>

lookLater ==
  /\ Free
  /\ owedLater
  /\ owedLater' = FALSE
  /\ shows' = IF composing THEN shows ELSE ToShow
  /\ UNCHANGED <<page, hears, held, composing, owedNow>>

Write(text) ==
  /\ ~owedNow
  /\ held # text
  /\ held' = text
  /\ shows' = IF page = "live" THEN text ELSE shows
  /\ UNCHANGED <<page, hears, composing, owedNow, owedLater>>

leave ==
  /\ Free
  /\ page' = "left"
  /\ composing' = FALSE
  /\ owedLater' = FALSE
  /\ UNCHANGED <<hears, held, shows, owedNow>>

take_a == Take("a") /\ TRUE
take_b == Take("b") /\ TRUE
refuse_a == Refuse("a") /\ TRUE
refuse_b == Refuse("b") /\ TRUE
write_a == Write("a") /\ TRUE
write_b == Write("b") /\ TRUE

Next ==
  \/ take_a \/ take_b \/ refuse_a \/ refuse_b
  \/ commitTaken \/ commitRefused
  \/ startComposing \/ endComposing
  \/ look \/ lookLater
  \/ write_a \/ write_b
  \/ leave

Spec == Init /\ [][Next]_vars /\ WF_vars(look) /\ SF_vars(lookLater)

theStateIsTyped ==
  /\ page \in {"live", "left"}
  /\ hears \in {"input", "change"}
  /\ held \in Values
  /\ shows \in Texts
  /\ composing \in BOOLEAN
  /\ owedNow \in BOOLEAN
  /\ owedLater \in BOOLEAN

aFieldAtRestShowsTheHeldText ==
  page = "live" /\ hears = "input" /\ held # "none" /\ ~composing /\ ~owedNow /\ ~owedLater
    => shows = held

aFieldThatLeftOwesNothing == page = "left" => ~owedNow /\ ~owedLater

Looks == look \/ lookLater

aLookLeavesTextBeingComposed == [][Looks /\ composing => shows' = shows]_vars

aLookLeavesTextTheAppDoesNotHold == [][Looks /\ held = "none" => shows' = shows]_vars

textTheAppHearsOnLeavingStaysUntilThen ==
  [][hears = "change" /\ (refuse_a \/ refuse_b \/ endComposing) => ~owedNow' /\ owedLater' = owedLater]_vars

aLookShowsTheHeldText ==
  [][Looks /\ held # "none" /\ ~composing => shows' = held]_vars

aCommitOwesALook == [][(commitTaken \/ commitRefused) /\ ~composing => owedLater']_vars

aFieldThatLeftIsNotWritten == [][page = "left" => shows' = shows]_vars

anOwedLookComes == (owedNow ~> ~owedNow) /\ (owedLater ~> ~owedLater)
====
