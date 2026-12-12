---- MODULE InputStates ----
EXTENDS Naturals, Sequences, FiniteSets

Inputs == {1, 2}
Asterisks == {"unset", "shown", "hidden"}

VARIABLES alive, marked, required, withAsterisk, withAria, labelIsDiv, error, success,
          withErrorStyles, label, asterisk, inputs
setup == <<marked, withAria, labelIsDiv, withErrorStyles>>
props == <<marked, required, withAsterisk, withAria, labelIsDiv, error, success,
           withErrorStyles>>
vars == <<alive, marked, required, withAsterisk, withAria, labelIsDiv, error, success,
          withErrorStyles, label, asterisk, inputs>>

Mounted(list) == {list[at] : at \in DOMAIN list}

JoinedBy(list, input) == Append(list, input)

LeftBy(list, input) == SelectSeq(list, LAMBDA each : each # input)

FieldHolder(list) == IF list = <<>> THEN 0 ELSE Head(list)

Asterisk(given, isMarked) == IF given = "unset" THEN isMarked ELSE given = "shown"

DescribedBy(isError, isSuccess) ==
  (IF isError THEN <<"error">> ELSE <<>>)
  \o (IF isSuccess THEN <<"success">> ELSE <<>>)
  \o <<"description">>

Look(isError, isSuccess, errorStyles) ==
  IF isError THEN (IF errorStyles THEN "error" ELSE "rest")
  ELSE IF isSuccess THEN "success" ELSE "rest"

Holding ==
  [id |-> TRUE,
   required |-> withAria /\ required,
   ariaRequired |-> withAria /\ ~required /\ Asterisk(withAsterisk, marked),
   labelledBy |-> withAria /\ labelIsDiv,
   describedBy |-> IF withAria THEN DescribedBy(error, success) ELSE <<>>,
   look |-> Look(error, success, withErrorStyles)]

NotHolding ==
  [id |-> FALSE,
   required |-> withAria /\ required,
   ariaRequired |-> FALSE,
   labelledBy |-> FALSE,
   describedBy |-> <<>>,
   look |-> Look(error, success, withErrorStyles)]

Page ==
  [label |-> FieldHolder(alive),
   asterisk |-> Asterisk(withAsterisk, marked),
   inputs |-> [input \in Inputs |->
                IF input \notin Mounted(alive) THEN "unmounted"
                ELSE IF input = FieldHolder(alive) THEN Holding
                ELSE NotHolding]]

Render ==
  /\ label' = Page'.label
  /\ asterisk' = Page'.asterisk
  /\ inputs' = Page'.inputs

Init ==
  /\ alive = <<>>
  /\ marked \in BOOLEAN
  /\ required = FALSE
  /\ withAsterisk = "unset"
  /\ withAria \in BOOLEAN
  /\ labelIsDiv \in BOOLEAN
  /\ error = FALSE
  /\ success = FALSE
  /\ withErrorStyles \in BOOLEAN
  /\ label = Page.label
  /\ asterisk = Page.asterisk
  /\ inputs = Page.inputs

Mount(input) ==
  /\ input \notin Mounted(alive)
  /\ alive' = JoinedBy(alive, input)
  /\ UNCHANGED props
  /\ Render

Unmount(input) ==
  /\ input \in Mounted(alive)
  /\ alive' = LeftBy(alive, input)
  /\ UNCHANGED props
  /\ Render

mount_1 == Mount(1) /\ TRUE
mount_2 == Mount(2) /\ TRUE
unmount_1 == Unmount(1) /\ TRUE
unmount_2 == Unmount(2) /\ TRUE

toggleRequired ==
  /\ required' = ~required
  /\ UNCHANGED <<alive, setup, withAsterisk, error, success>>
  /\ Render

nextAsterisk ==
  /\ withAsterisk' = CASE withAsterisk = "unset" -> "shown"
                       [] withAsterisk = "shown" -> "hidden"
                       [] withAsterisk = "hidden" -> "unset"
  /\ UNCHANGED <<alive, setup, required, error, success>>
  /\ Render

toggleError ==
  /\ error' = ~error
  /\ UNCHANGED <<alive, setup, required, withAsterisk, success>>
  /\ Render

toggleSuccess ==
  /\ success' = ~success
  /\ UNCHANGED <<alive, setup, required, withAsterisk, error>>
  /\ Render

Next ==
  \/ mount_1 \/ mount_2 \/ unmount_1 \/ unmount_2
  \/ toggleRequired \/ nextAsterisk \/ toggleError \/ toggleSuccess

Spec == Init /\ [][Next]_vars

Holders == {input \in Mounted(alive) : inputs[input].id}

aMountedInputHoldsTheField == alive # <<>> => Holders # {}

oneInputAtMostHoldsTheField == Cardinality(Holders) <= 1

theFirstMountedInputHoldsTheField == alive # <<>> => Holders = {Head(alive)}

theLabelNamesTheHolder ==
  /\ label = FieldHolder(alive)
  /\ label # 0 => inputs[label].id

onlyTheHolderIsDescribed ==
  \A input \in Mounted(alive) :
    ~inputs[input].id => /\ inputs[input].describedBy = <<>>
                         /\ ~inputs[input].labelledBy
                         /\ ~inputs[input].ariaRequired

asteriskFollowsWithAsteriskThenRequired ==
  asterisk = IF withAsterisk = "unset" THEN marked ELSE withAsterisk = "shown"

requiredIsNativeOrAriaNeverBoth ==
  \A input \in Mounted(alive) : ~(inputs[input].required /\ inputs[input].ariaRequired)

withoutAriaNoInputIsWired ==
  ~withAria => \A input \in Mounted(alive) :
                 /\ ~inputs[input].required
                 /\ ~inputs[input].ariaRequired
                 /\ ~inputs[input].labelledBy
                 /\ inputs[input].describedBy = <<>>

theDescriptionComesLast ==
  \A input \in Mounted(alive) :
    inputs[input].describedBy # <<>> =>
      inputs[input].describedBy[Len(inputs[input].describedBy)] = "description"

anErrorNeverLooksSuccessful ==
  \A input \in Mounted(alive) : error => inputs[input].look # "success"

unmountedInputsShowNothing ==
  \A input \in Inputs \ Mounted(alive) : inputs[input] = "unmounted"

aHolderKeepsTheFieldUntilItUnmounts ==
  [][alive # <<>> /\ Head(alive) \in Mounted(alive')
       => alive' # <<>> /\ Head(alive') = Head(alive)]_vars
====
