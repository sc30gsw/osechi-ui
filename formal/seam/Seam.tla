---- MODULE Seam ----
EXTENDS Naturals, Sequences

Clicks == {"none", "pass", "prevent"}

VARIABLES styledId, componentId, sdkId, styledClick, componentClick, sdkClick,
          alreadyPrevented, toldId, partId, class, ran, decided
vars == <<styledId, componentId, sdkId, styledClick, componentClick, sdkClick,
          alreadyPrevented, toldId, partId, class, ran, decided>>

Told == IF styledId # "none" THEN styledId ELSE componentId

Part ==
  IF styledId # "none" THEN styledId
  ELSE IF componentId # "none" THEN componentId
  ELSE sdkId

Hears(isSdk, prevented, stopped) ==
  /\ ~stopped
  /\ ~(isSdk /\ prevented)

After(click, prevented) == prevented \/ click = "prevent"

ConsumerHears == Hears(FALSE, alreadyPrevented, FALSE)
ConsumerRan == ConsumerHears /\ styledClick # "none"
AfterConsumer == IF ConsumerRan THEN After(styledClick, alreadyPrevented) ELSE alreadyPrevented
StoppedAfterConsumer == ConsumerRan /\ ~alreadyPrevented /\ styledClick = "prevent"

ComponentHears == Hears(FALSE, AfterConsumer, StoppedAfterConsumer)
ComponentRan == ComponentHears /\ componentClick # "none"
AfterComponent == IF ComponentRan THEN After(componentClick, AfterConsumer) ELSE AfterConsumer
StoppedAfterComponent ==
  StoppedAfterConsumer \/ (ComponentRan /\ ~AfterConsumer /\ componentClick = "prevent")

SdkHears == Hears(TRUE, AfterComponent, StoppedAfterComponent)
SdkRan == SdkHears /\ sdkClick # "none"

Ran ==
  (IF ConsumerRan THEN <<"consumer">> ELSE <<>>)
    \o (IF ComponentRan THEN <<"component">> ELSE <<>>)
    \o (IF SdkRan THEN <<"sdk">> ELSE <<>>)

Init ==
  /\ styledId \in {"none", "styled"}
  /\ componentId \in {"none", "component"}
  /\ sdkId \in {"none", "sdk"}
  /\ styledClick \in Clicks
  /\ componentClick \in Clicks
  /\ sdkClick \in Clicks
  /\ alreadyPrevented \in BOOLEAN
  /\ toldId = "none"
  /\ partId = "none"
  /\ class = "none"
  /\ ran = <<>>
  /\ decided = FALSE

bind ==
  /\ ~decided
  /\ decided' = TRUE
  /\ toldId' = Told
  /\ partId' = Part
  /\ class' = "ours"
  /\ ran' = Ran
  /\ UNCHANGED <<styledId, componentId, sdkId, styledClick, componentClick, sdkClick,
                 alreadyPrevented>>

Next == bind

Spec == Init /\ [][Next]_vars

theSdkIsToldTheConsumerElseTheComponent ==
  decided => toldId = Told

thePartTakesTheFirstIdGiven ==
  decided => partId = Part

theClassIsOursAlone ==
  decided => class = "ours"

handlersRunInOrderUntilOnePrevents ==
  decided => ran = Ran

theSdkNeverHearsAPreventedEvent ==
  decided /\ alreadyPrevented => "sdk" \notin {ran[i] : i \in 1..Len(ran)}
====
