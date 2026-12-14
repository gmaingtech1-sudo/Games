# Nicko Pay

A property-trading board game for phones. Roll the dice around a neon city, buy shops, upgrade them into Stars, charge your rivals fees, buy their places out from under them, ride the Hyperloop and grab the Jackpot. Play against computer players, or pass the phone around with friends (2 to 4 players, any mix).

It's plain HTML, CSS and JavaScript. There's no build step and nothing to install. The board, dice, cards and the Glitch Wheel are all drawn in code and the sound effects are synthesised, so the only image files are the app icons. After the first visit it also works offline.

**On Android:** install the APK from [`../nicko-pay-android`](../nicko-pay-android).

## How to play

Everyone starts with **N$1,500**. On your turn, roll two dice and move clockwise around the 28-tile board. Doubles pay N$50 cashback.

| Tile | What happens |
| --- | --- |
| 💸 **Pay Day** | +N$200 every time you pass it, and +N$200 more if you land right on it. Passing it also lets you upgrade one of your places by a level, wherever it is. |
| 🍋 **Places** (18 of them) | Free: buy it. Yours: upgrade it. A rival's: pay their fee, then you may buy it out. |
| 🚄 **Hyperloop** (2 stations) | Buy them like places. The fee is N$50 for each station the owner has. After landing on one you can ride to any tile on the board for N$50, or free on your own station. |
| 💳 **Lucky Tap** | Draw a card. Mostly money, mostly good. |
| 🎁 **Mystery Box** | Draw a card: dashes, warps, swaps and tokens to keep. |
| 📶 🛍️ **Bills** | Pay N$75 or N$150 into the Jackpot. |
| ❄️ **Frozen** | Your card freezes. Next turn, pay N$50 (or use a Defrost token) to roll, or skip the turn. |
| 💰 **Jackpot** | Take everything in the pot. Bills, fines, fares and unfreezing fees all go in. |
| 🌀 **Glitch** | Spin the Glitch Wheel: cash, a free upgrade, a warp to Pay Day, money from everyone, a loss, or a freeze. |

### Places, upgrades and buyouts

- The 18 places are in six districts: Snack Street, Cozy Corner, Fun Zone, Gourmet Row, Tech Park and Skyline. Own a **whole district** and every fee in it doubles.
- Each place has **three upgrade levels**. Upgrade by landing on it, or by picking it when you pass Pay Day. Fees climb steeply with each level. Level 3 is a **Star** ⭐.
- After paying a rival's fee you can **buy the place out** for 1.5× what it cost its owner (price plus upgrades). They can't say no, and the upgrades come with it. **Stars can't be bought out.**
- **City boom:** every 10 rounds, all fees go up by a quarter of their normal amount (×1.25, then ×1.5, …). Late game gets expensive.

### Tokens

Some cards are kept until you need them: 🛡️ **Fee Shield** (your next fee is waived), 🔥 **Defrost** (unfreeze for free) and 🏷️ **Mega coupon** (your next purchase is half price). They show on your player chip.

### Running out of money

If you owe more than you have, you sell places back to the bank for half what they cost (price plus upgrades). If that still isn't enough, you're bankrupt: the creditor gets your remaining cash, your places go back to the bank, and you're out.

### Winning

Pick 10, 20 or 30 rounds, or no limit. The game ends when only one player is left, or when the rounds run out. Then the player with the highest **net worth** (cash plus what their places and upgrades cost) wins.

### Tips

- Tap any tile to see its price, fee at every level, owner and buyout price.
- Tap a player chip to see what they own and which tokens they hold.
- ☰ opens the menu: rules, sound, vibration, a fast speed, a new game or the main menu.
- The game saves at the start of every turn. **Continue game** on the title screen picks up where you left off.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The three screens (title, setup, game) and the pop-up sheet |
| `css/style.css` | All the styling and animations |
| `js/board.js` | The board's 28 tiles, districts, prices, fee tables, cards and the Glitch Wheel |
| `js/game.js` | The rules, the turn loop and the computer players |
| `js/ui.js` | The board, tokens, dice, player chips, action panel, cards, wheel and pop-ups |
| `js/main.js` | Title and setup screens, menu, rules, settings and saving |
| `js/audio.js` | Synthesised sound effects |
| `js/host.js` | The bridge to the Android app (saving and vibration), with browser fallbacks |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and install-to-home-screen |

To play it locally, serve this folder with any static web server (for example `python3 -m http.server`) and open it in a browser.
