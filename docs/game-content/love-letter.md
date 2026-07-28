# Love Letter (Premium Edition) — card content

Raw content captured from the user, for the follow-up game-data authoring task
(see `docs/superpowers/specs/2026-07-28-card-template-design.md` for the engine
this feeds into). Not yet mapped to card `position` numbers or a `data.csv`.

Format as provided: `<value> - <name> (<count> cards)` then description.

## 9 - Bishop (1 card)
Choose another player and name a number. If their hand contains a card of that
number, you win an Affection Token immediately (the round continues), and they
must discard and redraw.

## 8 - Princess (1 card)
If you play or discard this card for any reason, you are immediately knocked
out of the round.

## 6 - King (1 card)
Choose another player and trade hands with them.

## 6 - Constable (1 card)
If you played or discarded this card and are knocked out before the end of the
round, you win an Affection Token.

## 7 - Countess (1 card)
Does nothing when played, but if you have this card and either the King or
Prince in your hand, you must discard the Countess.

## 7 - Dowager Queen (1 card)
Choose another player and privately compare hands; the player with the higher
numbered card is eliminated.

## 4 - Handmaid (2 cards)
You are immune to the effects of other players' cards until the start of your
next turn.

## 4 - Sycophant (2 cards)
Choose another player to be the target for the next card played targeting an
opponent.

## 5 - Prince (2 cards)
Choose any player (including yourself) to discard their hand and draw a new
one.

## 5 - Count (2 cards)
If you have played or discarded this card and remain in play until the end of
the round, add 1 to the strength of the card in your hand.

## 2 - Priest (2 cards)
Privately look at another player's hand.

## 2 - Cardinal (2 cards)
Choose any two players to trade hands. You may then look at one of those hands
if you chose to swap them.

## 3 - Baron (2 cards)
Choose another player and privately compare hands; the player with the lower
numbered card is eliminated.

## 3 - Baroness (2 cards)
Privately look at up to two other players' hands.

## 1 - Guard (8 cards total in this layout)
Choose another player and name a number other than 1. If their hand contains a
card of that number, they are knocked out of the round.

## 0 - Jester (1 card)
Choose another player and give them the Jester token. If that player wins the
round, you also win an Affection Token.

## 0 - Assassin (1 card)
Does nothing when played directly, but if another player targets you with a
Guard, you can reveal the Assassin to knock that attacker out of the round and
draw a replacement card.

<!-- Card count: 22 (six count-1 cards + eight count-2 cards, ranks 2-9) + 8
Guard + 1 Jester + 1 Assassin = 32. Matches the 32-card deck size. -->
