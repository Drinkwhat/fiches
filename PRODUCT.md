# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Groups of friends playing live poker in the evening around a table at home. When two needs conflict, that evening wins. The app also serves families playing tombola (Italian bingo) and other games.

Everyone uses their own phone. Whoever creates the table is the banker and usually plays too. A computer or TV can show the whole table.

## Product Purpose
Counts chips in place of physical ones: the cards stay real, on the table. It works if nobody has to do sums by hand and if looking at the phone does not interrupt the evening.

## Positioning
It replaces only the chips, not the game: no virtual cards and no enforced turns.

## Operating Context
- People play in person. Players manage turns, not the app.
- Joining takes a code or QR, with no account.
- State refreshes every 2 seconds.
- The server does not know whether a hand is on the flop, turn or river: even bets do not mean the hand is over.

## Capabilities and Constraints
- Texas Hold'em poker: automatic blinds and dealer button, timed blind increases, call, raise, fold, all-in, side pots.
- Blackjack: the table's creator is the dealer and does not bet; one bet per round, double, split up to 4 hands, payouts per hand. No insurance.
- Tombola: cards and the caller's board; the banker awards prizes.
- Free play: bet at will; the banker awards the pot.
- The banker tops up players and undoes the last 10 moves.
- Up to 30 players; names up to 20 characters; amounts up to 1 billion.
- The server only serves text files (HTML, JS, CSS, JSON, SVG): no fonts or binary images as separate files.
- Interface in Italian. Terms: piatto (pot), buio (blind), banco (banker), vedo (call), rilancio (raise), fold, check, all-in, raddoppia (double), dividi (split), pari (push).

## Product Principles
- The exact amount is always written in digits.
- The controls for a move are reachable without scrolling.
- The banker's controls appear when they are needed.
- Animations never block a move.

## Accessibility & Inclusion
- WCAG 2.1 AA: contrast, touch targets of at least 44 px, keyboard and screen reader use.
- With "reduce motion" on, only the digits change.
