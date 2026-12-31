---
name: Fiches
description: Real chips as the controls, on a charcoal background.
colors:
  ground: "#26272c"
  well: "#1b1c20"
  card: "#33343b"
  raised: "#44464f"
  ink: "#f5f2ea"
  muted: "#bab8b1"
  border: "#7d7f8a"
  blue: "#2c63d6"
  focus: "#9dbdff"
  chip-1: "#e9e4d8"
  chip-5: "#b92b2b"
  chip-25: "#1a7a45"
  chip-100: "#131316"
  chip-500: "#6f3a9c"
  chip-1000: "#e8b52e"
typography:
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1rem"
  number:
    fontFamily: "Cifre, Rockwell, Georgia, serif"
    fontWeight: 800
rounded:
  control: "10px"
  dock: "16px"
  sheet: "20px"
---

# Design

## Overview
A room in the evening, phones in hand around a table: a dark background that does not glare. Color comes from the chips; everything else is neutral.

## One screen, no scrolling
- Every phone screen fits the visible height, from 375×553 (iPhone SE with Safari's bars) upwards.
- The pot, my chips and the current move stay in view. Everything else lives in the Giocatori (players), Banco (banker) and Invita (invite) sheets, the only places that may scroll.
- The controls for a move sit at the bottom, in the `.dock` panel.
- Allowed exceptions: phones in landscape, and temporary notices (errors, rejoin requests) on short screens.

## Colors
- One color per value: 1 white, 5 red, 25 green, 100 black, 500 purple, 1000 yellow. With large starting stacks the values are multiplied by 10, 100...
- Chip colors only ever indicate values, never actions.
- Ivory: primary action. Blue: putting in more chips than required (Rilancio, Punto). Gray: everything else.

## Typography
- Chip digits and large amounts use `Cifre`: Besley ExtraBold reduced to its digits and embedded in the CSS. It contains only digits and signs, so do not use it for words.
- Everything else uses the system font.

## Components
- **Stack** (`Pile`): a chip seen in three-quarter view with notches on its edge. Its height is capped, so the exact amount is always written next to it.
- **Tray** (`Tray`): my stacks. When betting is possible, each stack is a button.
- **Sheet** (`Sheet`): a native `<dialog>`, rising from the bottom on phones and centered on large screens.
- **Overview** (`Board`): an oval for up to 9 players, then a grid. Sizes follow `--u`.

## Motion
Chips move only when someone bets or wins: under half a second, without blocking taps. Sheets rise in 240 ms. With "reduce motion" nothing moves.

## Do's and Don'ts
- Show a banker control only when it is needed.
- Do not open "Chi vince?" (who wins?) just because bets are even: that happens on every betting round.
- No boxes inside boxes, no glows.
