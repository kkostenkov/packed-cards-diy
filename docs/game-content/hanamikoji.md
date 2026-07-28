# Hanamikoji — card content

Raw content captured from the user, for the follow-up game-data authoring task
(see `docs/superpowers/specs/2026-07-28-card-template-design.md` for the engine
this feeds into). Not yet mapped to card `position` numbers or a `data.csv`.
Deck uses 28 of the 32 card positions (per user, Hanamikoji is a 28-card game):
7 unique Geisha cards (one each) + 21 Item cards (7 types, varying counts).

## Geisha Cards (one card of each — 7 total)

Each geisha has a charm/point value (values sum to 21, standard Hanamikoji
scoring total):

| Geisha | Points |
|---|---|
| Two women interacting | 5 |
| Woman with tea setup | 4 |
| Woman playing instrument (shamisen) | 3 |
| Woman in blue gown with umbrella | 3 |
| Woman in patterned yellow gown | 2 |
| Woman holding a fan | 2 |
| Woman in purple robe | 2 |

## Item/Symbol Cards (21 total)

Each item type corresponds to one of the geisha above (matched by symbol —
tea, shamisen, umbrella, etc.). Number = count of that card in the deck:

| Item | Count |
|---|---|
| Cherry blossom / floral pattern card | 5 |
| Teapot and tea cup card | 4 |
| Shamisen (string instrument) card | 3 |
| Paper umbrella card | 3 |
| Scroll/writing card | 2 |
| Hand fan card | 2 |
| Flute/pipe card | 2 |

<!-- Card count: 7 Geisha (one each) + (5+4+3+3+2+2+2)=21 Item cards = 28.
Matches the stated 28-card deck size. Item-to-Geisha symbol pairing (e.g.
teapot item <-> "Woman with tea setup" geisha) implied by the theme but not
yet explicitly confirmed by the user. -->
