---- MODULE NestedScheme ----

VARIABLES inside, hasRoot, givenScheme, decision, decided
vars == <<inside, hasRoot, givenScheme, decision, decided>>

Nested ==
  IF ~inside \/ hasRoot THEN "own"
  ELSE IF givenScheme THEN "throw"
  ELSE "pass"

Init ==
  /\ inside \in BOOLEAN
  /\ hasRoot \in BOOLEAN
  /\ givenScheme \in BOOLEAN
  /\ decision = "none"
  /\ decided = FALSE

decide ==
  /\ ~decided
  /\ decided' = TRUE
  /\ decision' = Nested
  /\ UNCHANGED <<inside, hasRoot, givenScheme>>

Next == decide

Spec == Init /\ [][Next]_vars

aRootOrNoOuterProviderOwnsTheScheme ==
  decided /\ (~inside \/ hasRoot) => decision = "own"

schemePropsWithoutARootThrow ==
  decided /\ inside /\ ~hasRoot /\ givenScheme => decision = "throw"

aNestedProviderWithNoSchemePropsPassesTheOuterOn ==
  decided /\ inside /\ ~hasRoot /\ ~givenScheme => decision = "pass"
====
