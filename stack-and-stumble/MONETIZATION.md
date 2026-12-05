# Stack & Stumble: how it could make money

## The idea in one line

Free to play, and earning only from things players *want*: looks, personality and more ways to play. Never from making the game easier for people who pay. The stick figure is the star, so most of what we sell makes **him** funnier, cooler or more yours.

Why no pay-to-win: the core joy is the duel with a little guy who reacts to everything you do. If paying made the game easier, the score boards and the Daily Challenge would stop meaning anything, and those are what bring people back.

## What players would pay for

| Package | What's in it | Price (USD) | Why people buy it |
|---|---|---|---|
| **Outfit packs** | 3 new climbers each, with their own moves, sayings and celebrations (e.g. *Pirates*: captain, parrot, sea monster; *Spooky*: ghost, mummy, vampire) | $1.99 per pack | The outfits already have personality, so a new one feels like a new character, not just a hat. |
| **Climber Pass** (seasonal, 8 weeks) | 30 tiers you climb by playing; free track (coins, 2 outfits), paid track (6 outfits, victory dances, a block skin, a trail effect, a profile badge) | $4.99 per season | Gives regular players a goal and a reason to come back each day. |
| **World packs** | 2 new worlds with new rules (e.g. *Haunted House*: blocks turn invisible; *Space Station*: low gravity, pieces float) plus a new Swarm variant | $2.99 per pack | More gameplay, and it works for both Classic and Escape. |
| **Block skins** | Candy, neon, stone, wood, pixel art | $0.99 each or $2.99 for 5 | The thing you look at most while playing. |
| **Victory dances and emotes** | New celebrations and taunts he does when he gets out, or when you shake him off | $0.99 each | Quick, cheap, impulse buys that you see every game. |
| **Coin bundles** | 500 / 1,200 / 3,000 coins | $0.99 / $1.99 / $4.99 | Lets impatient players skip the grind for outfits they could earn anyway. |
| **Supporter pack** | Removes ads, a gold "Supporter" climber, double daily coins | $3.99 once | For people who just like the game and want to chip in. |

### Ads (for free players only, never forced mid-game)

- **Rewarded video:** "watch an ad to double the coins from this game", or "watch an ad for one extra teleport button" in Escape. Players choose it.
- **One interstitial at most every 3 games**, only on the game-over screen. Removed by any purchase.

### Rough revenue picture

With 10,000 monthly players, a typical casual-game mix is around 2 to 4% buying something (about 200 to 400 payers, at roughly $3 to $5 a month each) plus rewarded ads at about $5 to $15 per 1,000 views. That's roughly **$1,000 to $2,500 a month** at that size. These are ballpark industry figures, not a promise; the real numbers come from testing.

## What's built in the game today

- **Coins:** earned every game (more for high scores, escapes, the Daily and long Swarm runs) and saved in the browser.
- **Shop:** spend coins on climbers. Every climber can still be unlocked free by playing (their goal is shown), so nothing is locked behind money.
- **Premium packs** are listed as "coming soon". **Nothing charges real money yet**, and there are no payment forms.

## What's needed before real money can be taken

1. **Accounts and saves on a server.** Today progress lives in the browser and can be cleared or edited. Paid items need an account (email or Google/Apple sign-in) and a server that records what each player owns.
2. **A payment provider.**
   - On the web: Stripe Checkout (Stripe hosts the payment page, so we never touch card numbers).
   - On phones: Apple and Google in-app purchases are required for digital goods. The game can be wrapped as an app with Capacitor.
3. **Purchase checks on the server.** The server confirms each payment with Stripe/Apple/Google before unlocking anything.
4. **An ad network.** For the web, AdSense for Games or a portal's ad system; for apps, AdMob or AppLovin.
5. **Legal basics.** A privacy policy, terms, refund policy, sales tax/VAT handling (Stripe Tax or the app stores handle most of it), and age ratings. Avoid random loot boxes: they're restricted in several countries and players dislike them.
6. **Hosting outside claude.ai.** The claude.ai artifact is perfect for playtesting and sharing, but it can't take payments. The live game would run on its own site, on game portals (Poki, CrazyGames: they share ad revenue and bring players for free), and in the app stores.

## Suggested order

1. **Now:** keep improving the free game, measure what people play (which modes, how long, where they quit).
2. **Launch on a game portal** (Poki/CrazyGames) with rewarded ads only. No accounts needed; it tests whether people stick around.
3. **Add accounts and the shop with real outfit packs** (cheapest to make: new outfits reuse the animation system).
4. **First Climber Pass season** once there's a steady group of returning players.
5. **Phone apps** once the web version proves itself.

## Things to watch

- **Day-1 and day-7 return rate.** Do people come back? The Daily Challenge and the Pass exist for this.
- **Share of players who buy anything**, and which items sell. Make more of whatever sells.
- **Ad complaints.** If ads hurt return rates, cut them back.
