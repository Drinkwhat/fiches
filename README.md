# Fiches

Poker chips on your phone, real cards on the table. *Fiches* is Italian for poker chips, and the app's interface is in Italian.

<p>
  <img src="docs/partita.gif" height="380" alt="On the phone: tapping chips to raise sends them into the pot">
  <img src="docs/schermo.png" height="380" alt="The big screen: five players around the pot with their bets">
</p>

- **Separate tables**: whoever creates a table is the banker and invites the others with a code or QR.
- **Texas Hold'em poker**: automatic blinds and dealer button, blinds that double every so many minutes (set when creating the table, applied from the next hand), call, raise (minimum, half pot, pot, maximum), fold, all-in and side pots. Players keep track of turns themselves.
- **Blackjack**: whoever creates the table is the dealer. Players bet, double and split; the dealer marks how each hand went and the app pays from the dealer's chips (blackjack pays 3 to 2, rounded down). If the dealer runs out, the missing chips count as a top-up.
- **Big screen**: on a computer or TV, choose "Schermo" and enter the code to show the whole table without taking a seat. Phones show only that player's own situation; anyone playing from a computer sees both.
- **Tombola** (Italian bingo): the table's creator sets the price of a card; the caller's board (*tabellone*) costs as much as 6 cards. The banker awards prizes from the pot, and once it is empty everyone buys new cards.
- **Free play**: bet whenever you like; the banker awards the pot, in parts if needed.
- The banker can top up players and undo the last 10 moves.
- Changed phones? Enter your name again and ask to rejoin: the banker confirms, or another player does if it is the banker who is rejoining.
- Tables delete themselves 30 days after the last move.

## Running locally

Requires Node.js 22 or later. Tables are kept in memory, so restarting the server clears them.

```bash
npm --prefix client install
npm run build
npm start          # prints the addresses to open
npm test
```

To play from phones on the same Wi-Fi network, open the "Dai telefoni" (from phones) address on the computer too: the QR code uses the page's own address, so it would not work with `localhost`.

To work on the interface, run `npm run dev` and, in another terminal, `npm --prefix client start` (http://localhost:3000).

## Deploying to AWS

You need the AWS CLI configured and an S3 bucket in Milan (`eu-south-1`) to upload the code. The app's address is printed at the end.

```bash
AWS_PROFILE=profile BUCKET=bucket-name npm run deploy
```

### Spending safeguards

- CloudFront uses the flat-rate free plan: no overage charges, even under attack. It blocks IPs that exceed 10,000 requests in 5 minutes.
- The Lambda only answers CloudFront, with at most 5 concurrent executions.
- If requests exceed 2,000 per minute for 3 minutes, or 250,000 in a day, the app shuts itself down. To turn it back on:

```bash
AWS_PROFILE=profile npm run riaccendi
```

## Structure

- `server/game.js`: the rules, as pure functions with no network or database
- `server/store.js`: storage in DynamoDB, or in memory when running locally
- `server/index.js`: Lambda handler, API and client files
- `client/`: React interface
- `breaker/`: shuts the app down when the spending alarms go off
- `template.yaml`: Lambda, DynamoDB and automatic breaker (Milan)
- `edge.yaml`: CloudFront, WAF and free plan (us-east-1)

## License

[MIT](LICENSE)
