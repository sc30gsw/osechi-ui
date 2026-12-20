---- MODULE ColorScheme ----

Schemes == {"light", "dark", "auto"}
Computed == {"light", "dark"}
Forces == {"none", "light", "dark"}
Stored == {"none"} \cup Schemes

VARIABLES default, stored, force, prefersDark, read, written
vars == <<default, stored, force, prefersDark, read, written>>

Held ==
  IF force # "none" THEN force
  ELSE IF stored # "none" THEN stored
  ELSE default

ComputedOf(held) ==
  IF held = "auto" THEN IF prefersDark THEN "dark" ELSE "light" ELSE held

Shown == ComputedOf(Held)

Accepted == force = "none"

Init ==
  /\ default \in Schemes
  /\ stored \in Stored
  /\ force \in Forces
  /\ prefersDark \in BOOLEAN
  /\ read = FALSE
  /\ written = "none"

readManager ==
  /\ ~read
  /\ read' = TRUE
  /\ written' = Shown
  /\ UNCHANGED <<default, stored, force, prefersDark>>

write ==
  /\ read
  /\ written' = Shown
  /\ UNCHANGED <<default, stored, force, prefersDark, read>>

setLight ==
  /\ Accepted
  /\ stored' = "light"
  /\ written' = IF read THEN ComputedOf("light") ELSE written
  /\ UNCHANGED <<default, force, prefersDark, read>>

setDark ==
  /\ Accepted
  /\ stored' = "dark"
  /\ written' = IF read THEN ComputedOf("dark") ELSE written
  /\ UNCHANGED <<default, force, prefersDark, read>>

setAuto ==
  /\ Accepted
  /\ stored' = "auto"
  /\ written' = IF read THEN ComputedOf("auto") ELSE written
  /\ UNCHANGED <<default, force, prefersDark, read>>

toggle ==
  /\ Accepted
  /\ LET current ==
       IF read THEN Shown
       ELSE ComputedOf(IF force # "none" THEN force ELSE default)
     IN /\ stored' = IF current = "light" THEN "dark" ELSE "light"
        /\ written' = IF read THEN ComputedOf(IF current = "light" THEN "dark" ELSE "light") ELSE written
  /\ UNCHANGED <<default, force, prefersDark, read>>

clear ==
  /\ Accepted
  /\ stored' = default
  /\ written' = IF read THEN ComputedOf(default) ELSE written
  /\ UNCHANGED <<default, force, prefersDark, read>>

flip ==
  /\ prefersDark' = ~prefersDark
  /\ written' = IF read THEN IF Held = "auto" THEN IF ~prefersDark THEN "dark" ELSE "light" ELSE Held ELSE written
  /\ UNCHANGED <<default, stored, force, read>>

forceLight ==
  /\ force' = "light"
  /\ written' = IF read THEN ComputedOf("light") ELSE written
  /\ UNCHANGED <<default, stored, prefersDark, read>>

forceDark ==
  /\ force' = "dark"
  /\ written' = IF read THEN ComputedOf("dark") ELSE written
  /\ UNCHANGED <<default, stored, prefersDark, read>>

lift ==
  /\ force' = "none"
  /\ written' = IF read THEN ComputedOf(IF stored # "none" THEN stored ELSE default) ELSE written
  /\ UNCHANGED <<default, stored, prefersDark, read>>

Next ==
  \/ readManager
  \/ write
  \/ setLight
  \/ setDark
  \/ setAuto
  \/ toggle
  \/ clear
  \/ flip
  \/ forceLight
  \/ forceDark
  \/ lift

Spec == Init /\ [][Next]_vars /\ WF_vars(readManager) /\ WF_vars(write)

nothingIsWrittenBeforeTheManagerIsRead ==
  ~read => written = "none"

aReadProviderWritesTheComputedScheme ==
  read => written = Shown

aForcedSchemeRefusesTheControls ==
  [][Accepted \/ UNCHANGED stored]_vars

autoWritesLightOrDark ==
  written \in {"none"} \cup Computed

theProviderEventuallyReads ==
  <>(read)
====
