---- MODULE MaskEdit ----
EXTENDS Naturals, Sequences, FiniteSets

Slots == <<"literal", "token", "literal", "token">>
Size == Len(Slots)
Width == 2
Chars == {1, 2}
Raws == UNION {[1..n -> Chars] : n \in 0..Width}
Carets == 0..Size

VARIABLES raw, start, end
vars == <<raw, start, end>>

Init ==
  /\ raw \in Raws
  /\ start \in Carets
  /\ end \in Carets
  /\ start <= end

Min(a, b) == IF a <= b THEN a ELSE b
Max(a, b) == IF a >= b THEN a ELSE b

IsToken(at) == Slots[at] = "token"
TokensUpTo(caret) == Cardinality({at \in 1..caret : IsToken(at)})
TokensFrom(caret) == {at \in (caret + 1)..Size : IsToken(at)}
TokensTo(caret) == {at \in 1..caret : IsToken(at)}
First(slots) == CHOOSE at \in slots : \A other \in slots : at <= other
Last(slots) == CHOOSE at \in slots : \A other \in slots : at >= other

EndOf(count) ==
  LET free == {at \in 1..Size : IsToken(at) /\ TokensUpTo(at) > count}
  IN IF free = {} THEN Size ELSE First(free) - 1

Limit(value) == EndOf(Len(value))
Written(value) == IF value = <<>> THEN 0 ELSE Limit(value)

Before(caret) == SubSeq(raw, 1, Min(TokensUpTo(caret), Len(raw)))
After(caret) == SubSeq(raw, TokensUpTo(caret) + 1, Len(raw))
Fitting(value) == SubSeq(value, 1, Min(Width, Len(value)))

Spliced(from, to, inserted) == Fitting(Before(from) \o inserted \o After(to))

Become(value, caret) ==
  /\ raw' = value
  /\ start' = Min(caret, Limit(value))
  /\ end' = Min(caret, Limit(value))

TypedFrom == Min(start, Written(raw))

Type(char) ==
  IF TokensFrom(TypedFrom) = {}
  THEN UNCHANGED vars
  ELSE LET at == First(TokensFrom(TypedFrom))
       IN Become(Spliced(at - 1, Max(end, TypedFrom), <<char>>), EndOf(TokensUpTo(at)))

paste ==
  /\ Become(Spliced(start, end, <<1, 2>>), EndOf(Len(Before(start)) + 2))
  /\ TRUE

EraseSelection == Become(Spliced(start, end, <<>>), start)

EraseBefore ==
  IF TokensTo(start) = {}
  THEN UNCHANGED vars
  ELSE LET at == Last(TokensTo(start)) IN Become(Spliced(at - 1, at, <<>>), at - 1)

backspace == IF start < end THEN EraseSelection ELSE EraseBefore

deleteKey ==
  IF start < end
  THEN EraseSelection
  ELSE LET ahead == TokensFrom(start)
       IN IF ahead = {} \/ First(ahead) > Written(raw)
          THEN UNCHANGED vars
          ELSE Become(Spliced(First(ahead) - 1, First(ahead), <<>>), start)

eraseToStart ==
  IF start < end THEN EraseSelection ELSE Become(Spliced(0, start, <<>>), 0)

cut ==
  /\ start < end
  /\ IF TokensUpTo(start) = TokensUpTo(end)
     THEN Become(raw, start)
     ELSE Become(Spliced(start, end, <<>>), EndOf(Len(Before(start))))

Go(caret) == start' = caret /\ end' = caret /\ UNCHANGED raw

phoneBackspace ==
  /\ start = end
  /\ start > 0
  /\ IF TokensTo(start) = {} THEN Go(start - 1) ELSE EraseBefore

arrowRight ==
  /\ start = end
  /\ IF start + 2 <= Size /\ ~IsToken(start + 2)
     THEN Go(IF TokensFrom(start + 1) = {} THEN Size ELSE First(TokensFrom(start + 1)) - 1)
     ELSE Go(Min(start + 1, Size))

arrowLeft ==
  /\ start = end
  /\ IF start = 0 THEN UNCHANGED vars
     ELSE IF TokensTo(start) = {} THEN Go(start - 1)
     ELSE IF Last(TokensTo(start)) = start THEN Go(start - 1)
     ELSE Go(Last(TokensTo(start)))

click ==
  /\ start = end
  /\ Go(IF start > Limit(raw) \/ start < First(TokensFrom(0)) - 1 THEN Limit(raw) ELSE start)

type_1 == Type(1) /\ TRUE
type_2 == Type(2) /\ TRUE

Next ==
  \/ type_1
  \/ type_2
  \/ paste
  \/ backspace
  \/ deleteKey
  \/ eraseToStart
  \/ cut
  \/ phoneBackspace
  \/ arrowRight
  \/ arrowLeft
  \/ click

Spec == Init /\ [][Next]_vars

theValueFitsTheMask == raw \in Raws /\ start \in Carets /\ end \in Carets /\ start <= end

aChangeLeavesOneCaretInTheValue ==
  [][raw' # raw => start' = end' /\ end' <= Limit(raw')]_vars

aSelectionLosesOnlyItsOwnCharacters ==
  [][(start < end /\ (backspace \/ deleteKey \/ eraseToStart \/ cut))
     => raw' = Before(start) \o After(end)]_vars

aTypedCharacterStandsBeforeTheCaret ==
  [][\A char \in Chars :
       (Type(char) /\ raw' # raw) =>
         /\ TokensUpTo(start') > 0
         /\ raw'[TokensUpTo(start')] = char]_vars

backspaceTakesAtMostOneCharacterFromACaret ==
  [][(start = end /\ (backspace \/ phoneBackspace)) => Len(raw) - Len(raw') \in {0, 1}]_vars

backspaceNeverSticksOnALiteral ==
  (start = end /\ TokensUpTo(start) \in 1..Len(raw)) =>
    /\ ENABLED <<backspace>>_vars
    /\ ENABLED <<phoneBackspace>>_vars

backspaceTakesTheCharacterBeforeTheCaret ==
  [][(start = end /\ TokensUpTo(start) \in 1..Len(raw) /\ (backspace \/ phoneBackspace))
     => Len(raw') = Len(raw) - 1]_vars
====
