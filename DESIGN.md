---
name: Fiches
description: Le fiches vere come comando, su fondo antracite.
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
Una stanza di sera, telefoni in mano attorno a un tavolo: fondo scuro che non abbaglia. Il colore viene dalle fiches, il resto è neutro.

## Una schermata, niente scorrimento
- Ogni schermata del telefono sta nell'altezza visibile, dal 375×553 (iPhone SE con le barre di Safari) in su.
- In vista restano piatto, le mie fiches e la mossa. Il resto sta nei pannelli Giocatori, Banco e Invita: solo lì si può scorrere.
- I comandi della mossa stanno in basso, nel riquadro `.dock`.
- Eccezioni ammesse: telefono in orizzontale e avvisi temporanei (errori, richieste di rientro) su schermi bassi.

## Colors
- Un colore per valore: 1 bianca, 5 rossa, 25 verde, 100 nera, 500 viola, 1000 gialla. Con molte fiches iniziali i valori si moltiplicano per 10, 100...
- I colori delle fiches indicano solo valori, mai azioni.
- Avorio: azione principale. Blu: mettere fiches oltre il necessario (Rilancio, Punto). Grigio: tutto il resto.

## Typography
- Cifre delle fiches e importi grandi in `Cifre`: è Besley ExtraBold ridotto alle cifre e incorporato nel CSS. Contiene solo cifre e segni: non usarlo per le parole.
- Tutto il resto nel carattere di sistema.

## Components
- **Pila** (`Pile`): fiche vista di tre quarti con tacche sul bordo. Ha un limite di altezza, quindi l'importo esatto è sempre scritto accanto.
- **Vassoio** (`Tray`): le mie pile. Quando si può puntare, ogni pila è un tasto.
- **Pannello** (`Sheet`): `<dialog>` nativo, dal basso sul telefono e al centro su schermi grandi.
- **Quadro generale** (`Board`): ovale fino a 9 giocatori, poi griglia. Le misure seguono `--u`.

## Motion
Le fiches si muovono solo quando si punta e quando si vince: meno di mezzo secondo, senza bloccare i tocchi. I pannelli salgono in 240 ms. Con «riduci movimento» non si muove niente.

## Do's and Don'ts
- Mostrare un comando del banco solo quando serve.
- Non aprire «Chi vince?» solo perché le puntate sono pari: succede a ogni giro.
- Niente riquadri dentro riquadri, niente bagliori.
