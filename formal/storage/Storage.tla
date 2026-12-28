---- MODULE Storage ----

Hooks == {"first", "second", "elsewhere"}
Pages == {"here", "there"}
Values == {"a", "b", "x", "y", "none"}

PageOf(hook) == IF hook = "elsewhere" THEN "there" ELSE "here"
Written(hook) == IF hook = "elsewhere" THEN "y" ELSE "x"

VARIABLES refused, secondFollows, secondDefault, stored, waiting, phase, held
setup == <<refused, secondFollows, secondDefault>>
vars == <<refused, secondFollows, secondDefault, stored, waiting, phase, held>>

Default(hook) == IF hook = "second" THEN secondDefault ELSE "a"
Follows(hook) == hook = "second" => secondFollows
Read == IF refused THEN "none" ELSE stored
OrDefault(value, hook) == IF value = "none" THEN Default(hook) ELSE value

Init ==
  /\ refused \in BOOLEAN
  /\ secondFollows \in BOOLEAN
  /\ secondDefault \in {"none", "b"}
  /\ stored \in {"none", "x"}
  /\ waiting = {}
  /\ phase = [hook \in Hooks |-> "off"]
  /\ held = [hook \in Hooks |-> "none"]

Store(value, page) ==
  IF refused \/ stored = value
  THEN UNCHANGED <<stored, waiting>>
  ELSE stored' = value /\ waiting' = waiting \cup (Pages \ {page})

Hears(peer, hook) ==
  peer # hook /\ PageOf(peer) = PageOf(hook) /\ phase[peer] # "off" /\ Follows(peer)

Tell(hook, value) ==
  /\ held' = [peer \in Hooks |->
       IF peer = hook THEN value
       ELSE IF Hears(peer, hook) THEN OrDefault(value, peer)
       ELSE held[peer]]
  /\ phase' = [peer \in Hooks |->
       IF peer = hook \/ Hears(peer, hook) THEN "kept" ELSE phase[peer]]

Start(hook) ==
  /\ phase[hook] = "off"
  /\ phase' = [phase EXCEPT ![hook] = "owes"]
  /\ held' = [held EXCEPT ![hook] = Read]
  /\ UNCHANGED <<setup, stored, waiting>>

Settle(hook) ==
  /\ phase[hook] = "owes"
  /\ UNCHANGED setup
  /\ LET now == OrDefault(Read, hook) IN
     IF now = "none"
     THEN /\ phase' = [phase EXCEPT ![hook] = "kept"]
          /\ held' = [held EXCEPT ![hook] = now]
          /\ UNCHANGED <<stored, waiting>>
     ELSE Store(now, PageOf(hook)) /\ Tell(hook, now)

Set(hook, value) ==
  /\ phase[hook] # "off"
  /\ UNCHANGED setup
  /\ LET now == OrDefault(value, hook) IN Store(now, PageOf(hook)) /\ Tell(hook, now)

Remove(hook) ==
  /\ phase[hook] # "off"
  /\ UNCHANGED setup
  /\ Store("none", PageOf(hook))
  /\ Tell(hook, Default(hook))

TellFromNoHook(value) ==
  /\ UNCHANGED setup
  /\ Store(value, "here")
  /\ held' = [hook \in Hooks |->
       IF PageOf(hook) = "here" /\ phase[hook] # "off" /\ Follows(hook)
       THEN OrDefault(value, hook)
       ELSE held[hook]]
  /\ phase' = [hook \in Hooks |->
       IF PageOf(hook) = "here" /\ phase[hook] # "off" /\ Follows(hook) THEN "kept" ELSE phase[hook]]

Arrive(page) ==
  /\ page \in waiting
  /\ waiting' = waiting \ {page}
  /\ held' = [hook \in Hooks |->
       IF PageOf(hook) = page /\ phase[hook] # "off" /\ Follows(hook)
       THEN OrDefault(stored, hook)
       ELSE held[hook]]
  /\ phase' = [hook \in Hooks |->
       IF PageOf(hook) = page /\ phase[hook] # "off" /\ Follows(hook) THEN "kept" ELSE phase[hook]]
  /\ UNCHANGED <<setup, stored>>

start_first == Start("first") /\ TRUE
start_second == Start("second") /\ TRUE
start_elsewhere == ~refused /\ Start("elsewhere")

settle_first == Settle("first") /\ TRUE
settle_second == Settle("second") /\ TRUE
settle_elsewhere == Settle("elsewhere") /\ TRUE

set_first == Set("first", Written("first")) /\ TRUE
set_second == Set("second", Written("second")) /\ TRUE
set_elsewhere == Set("elsewhere", Written("elsewhere")) /\ TRUE

unset_first == Set("first", "none") /\ TRUE
unset_second == Set("second", "none") /\ TRUE

remove_first == Remove("first") /\ TRUE
remove_second == Remove("second") /\ TRUE
remove_elsewhere == Remove("elsewhere") /\ TRUE

write_here == TellFromNoHook("x") /\ TRUE
drop_here == TellFromNoHook("none") /\ TRUE

arrive_here == Arrive("here") /\ TRUE
arrive_there == Arrive("there") /\ TRUE

start == start_first \/ start_second \/ start_elsewhere
settle == settle_first \/ settle_second \/ settle_elsewhere
set == set_first \/ set_second \/ set_elsewhere
unset == unset_first \/ unset_second
remove == remove_first \/ remove_second \/ remove_elsewhere
arrive == arrive_here \/ arrive_there

Next == start \/ settle \/ set \/ unset \/ remove \/ write_here \/ drop_here \/ arrive

Spec == Init /\ [][Next]_vars

Runs(hook) == phase[hook] # "off"

everyStateIsKnown ==
  /\ stored \in Values
  /\ waiting \subseteq Pages
  /\ phase \in [Hooks -> {"off", "owes", "kept"}]
  /\ held \in [Hooks -> Values]

aSettledHookWithADefaultIsNeverEmpty ==
  \A hook \in Hooks : phase[hook] = "kept" /\ held[hook] = "none" => Default(hook) = "none"

everyHookShowsWhatIsStoredOnceNothingWaits ==
  ~refused /\ stored # "none" =>
    \A hook \in Hooks :
      Runs(hook) /\ Follows(hook) /\ PageOf(hook) \notin waiting => held[hook] = stored

aHookThatSettlesTakesWhatIsStored ==
  [][settle /\ ~refused /\ stored # "none" =>
       stored' = stored /\ (settle_second => held'["second"] = stored)]_vars

aRefusedStorageNeverChanges ==
  [][refused => stored' = stored]_vars

aChangeReachesEveryHookOfThePage ==
  [][\A hook \in Hooks :
       set_first \/ set_second =>
         (hook # "elsewhere" /\ Runs(hook) /\ (Follows(hook) \/ set_second) => held'[hook] = "x")]_vars

aWriteWithNoHookReachesEveryHookOfThePage ==
  [][\A hook \in {"first", "second"} :
       Runs(hook) /\ Follows(hook) =>
         /\ write_here => held'[hook] = "x"
         /\ drop_here => held'[hook] = Default(hook)]_vars

hearingStoresNothing ==
  [][arrive => stored' = stored]_vars

aHookThatHeardOfARemovalDoesNotStoreItsDefaultAgain ==
  [][remove_first /\ ~refused =>
       stored' = "none" /\ (Runs("second") /\ secondFollows => phase'["second"] = "kept")]_vars
====
