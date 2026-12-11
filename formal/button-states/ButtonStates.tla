---- MODULE ButtonStates ----

VARIABLES disabled, dataDisabled, loading, phase, mounted, focused, click,
          focusFired, blurFired, attributes
vars == <<disabled, dataDisabled, loading, phase, mounted, focused, click,
          focusFired, blurFired, attributes>>

Phases == {"idle", "entering", "loading", "leaving"}

NextPhase(current, isLoading, transitionEnded) ==
  IF isLoading
  THEN IF current = "idle" \/ current = "leaving" THEN "entering"
       ELSE IF current = "entering" /\ transitionEnded THEN "loading"
       ELSE current
  ELSE IF current = "entering" \/ current = "loading" THEN "leaving"
       ELSE IF current = "leaving" /\ transitionEnded THEN "idle"
       ELSE current

LoaderMounted(current) == current # "idle"

FocusAttributes(isDisabled, isDataDisabled, isLoading) ==
  [disabled |-> isDisabled, ariaDisabled |-> isLoading, ariaBusy |-> isLoading,
   dataDisabled |-> isDisabled \/ isDataDisabled, dataLoading |-> isLoading]

ClickOutcome(isDisabled, isLoading) ==
  IF isDisabled \/ isLoading THEN "prevented" ELSE "handled"

Init ==
  /\ disabled = FALSE
  /\ dataDisabled = FALSE
  /\ loading = FALSE
  /\ phase = "idle"
  /\ mounted = FALSE
  /\ focused = FALSE
  /\ click = "none"
  /\ focusFired = FALSE
  /\ blurFired = FALSE
  /\ attributes = FocusAttributes(FALSE, FALSE, FALSE)

toggleDisabled ==
  /\ disabled' = ~disabled
  /\ focused' = IF ~disabled THEN FALSE ELSE focused
  /\ blurFired' = (~disabled /\ focused)
  /\ focusFired' = FALSE
  /\ click' = "none"
  /\ attributes' = FocusAttributes(~disabled, dataDisabled, loading)
  /\ UNCHANGED <<dataDisabled, loading, phase, mounted>>

toggleDataDisabled ==
  /\ dataDisabled' = ~dataDisabled
  /\ attributes' = FocusAttributes(disabled, ~dataDisabled, loading)
  /\ focusFired' = FALSE
  /\ blurFired' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<disabled, loading, phase, mounted, focused>>

toggleLoading ==
  /\ loading' = ~loading
  /\ phase' = NextPhase(phase, ~loading, FALSE)
  /\ mounted' = LoaderMounted(NextPhase(phase, ~loading, FALSE))
  /\ attributes' = FocusAttributes(disabled, dataDisabled, ~loading)
  /\ focusFired' = FALSE
  /\ blurFired' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<disabled, dataDisabled, focused>>

transitionEnds ==
  /\ phase \in {"entering", "leaving"}
  /\ phase' = NextPhase(phase, loading, TRUE)
  /\ mounted' = LoaderMounted(NextPhase(phase, loading, TRUE))
  /\ focusFired' = FALSE
  /\ blurFired' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<disabled, dataDisabled, loading, focused, attributes>>

focusButton ==
  /\ ~attributes.disabled
  /\ ~focused
  /\ focused' = TRUE
  /\ focusFired' = TRUE
  /\ blurFired' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<disabled, dataDisabled, loading, phase, mounted, attributes>>

blurButton ==
  /\ focused
  /\ focused' = FALSE
  /\ focusFired' = FALSE
  /\ blurFired' = TRUE
  /\ click' = "none"
  /\ UNCHANGED <<disabled, dataDisabled, loading, phase, mounted, attributes>>

clickButton ==
  /\ click' = ClickOutcome(disabled, loading)
  /\ focusFired' = FALSE
  /\ blurFired' = FALSE
  /\ UNCHANGED <<disabled, dataDisabled, loading, phase, mounted, focused, attributes>>

Next ==
  \/ toggleDisabled \/ toggleDataDisabled \/ toggleLoading \/ transitionEnds
  \/ focusButton \/ blurButton \/ clickButton

Spec == Init /\ [][Next]_vars

disabledNeverCallsOnClick == ~disabled \/ click # "handled"

loadingNeverCallsOnClick == ~loading \/ click # "handled"

aClickIsHandledExactlyWhenTheButtonIsEnabledAndNotLoading ==
  click = "none" \/ (click = "handled") = (~disabled /\ ~loading)

aButtonWithoutDisabledTakesFocus == (~disabled /\ ~focused) => ENABLED focusButton

disabledNeverHoldsFocus == ~disabled \/ ~focused

attributesMatchTheProps ==
  attributes = FocusAttributes(disabled, dataDisabled, loading)

loadingAttributesMatchProp ==
  /\ attributes.ariaDisabled = loading
  /\ attributes.ariaBusy = loading
  /\ attributes.dataLoading = loading
  /\ attributes.disabled = disabled
  /\ attributes.dataDisabled = (disabled \/ dataDisabled)

loaderMountedWhileLoadingOrLeaving == mounted = (loading \/ phase = "leaving")

loadingPhaseAgreesWithProp ==
  IF loading THEN phase \in {"entering", "loading"} ELSE phase \in {"idle", "leaving"}

focusAndBlurFireOncePerTransition ==
  [][/\ focusFired' = (~focused /\ focused')
     /\ blurFired' = (focused /\ ~focused')]_vars
====
