# Orbital Link: Homebound

A 22-chapter space-rescue adventure by **Algomoneyfest Studios**. Bring a stranded crew home in single-player mode or share a screen with a friend in simultaneous local co-op.

![Two players moving through the foundry while fighting robots](media/screenshots/local-co-op.jpg)

Explore damaged stations, repair a rescued starship, defend survivors, and choose how your crew finds its way home. Switch between first- and third-person views in supported missions. The game includes remappable desktop controls and six selectable languages: English, Spanish, Portuguese, French, German, and Italian.

## Play locally

Install Node.js 22.12 or newer, then run:

```bash
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:8810/). Press **Start the rescue** or select **2 players** for local co-op. The first mission teaches movement and interaction. Open **Options** to see or change each player's keys.

## Build and test

```bash
npm test
npm run build
npm run preview
```

The standalone build is written to `dist/` and the preview runs at `http://127.0.0.1:8811/`. The game uses JavaScript, Three.js, and WebGL. It stores standalone progress in the browser. `npm run build:crazygames` builds the separate CrazyGames SDK target.

## Screenshots

- [Outer hull](media/screenshots/outer-hull.jpg)
- [Derelict ship](media/screenshots/derelict-ship.jpg)
- [First-person boarding](media/screenshots/boarding.jpg)
- [Space combat](media/screenshots/space-combat.jpg)
- [Cockpit](media/screenshots/cockpit.jpg)
- [Garden rescue](media/screenshots/garden-rescue.jpg)

## Donations

If you enjoyed the game, you can [support Algomoneyfest Studios](donations.md). Donations are optional and do not affect gameplay or unlock rewards.

| Asset and network | Receiving address |
| --- | --- |
| [BTC · Bitcoin](donations.md#bitcoin-btc) | `bc1q982kzdhqpnx4d6g7hraxznelr5vasztg4crprg` |
| [USDT · TRON (TRC-20)](donations.md#tether-usd-usdt) | `TCTHUuN89nB9FEssRVuY4V9ubSm2ZPj4GQ` |
| [USDT · Ethereum (ERC-20)](donations.md#tether-usd-usdt) | `0x4587Cc04567C718Fa8174FAD0c8b9d36a2f1B81E` |
| [USDT · Polygon PoS](donations.md#tether-usd-usdt) | `0x4587Cc04567C718Fa8174FAD0c8b9d36a2f1B81E` |
| [SOL · Solana](donations.md#solana-sol) | `3Rcpk6Z5qL7zERjamUNLx6f1bwBy1RZRXZs1h1UVpJCd` |

See [donations.md](donations.md) for explorer links and the separate AMFT token address.

## Asset credits

See [ASSET-LICENSES.md](ASSET-LICENSES.md) for the scope of the code license and third-party asset notices.

Studio contact: [algomoneyfest@gmail.com](mailto:algomoneyfest@gmail.com) · [@AMoneyfest](https://x.com/AMoneyfest)
