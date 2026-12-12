<div align="center">

# OrbitAway · 请假宇宙

**Take a break from Earth.**

Tell a tiny travel agent about your day. Get a boarding pass for another planet and save the next seat for a friend.

**[Get a boarding pass ↗](https://zwenpeng.github.io/orbitaway/?lang=en)** · **[中文体验](https://zwenpeng.github.io/orbitaway/?lang=zh)** · [中文说明](README.zh-CN.md) · [Offline HTML](https://github.com/Zwenpeng/orbitaway/releases/latest/download/OrbitAway.html)

**[Watch the Chinese short film · 1:05](https://zwenpeng.github.io/orbitaway/watch.html)** · [Download the 1080p film](https://github.com/Zwenpeng/orbitaway/releases/download/v1.1.0/OrbitAway-zh.mp4) · [Claim seat 14B from the film](https://zwenpeng.github.io/orbitaway/?lang=en#join/ZZZ/qglc/2)

[![A flight to Quilt Nebula, a one-minute break in time lapse, and a postcard home](docs/demo-en.gif)](https://zwenpeng.github.io/orbitaway/?lang=en)

</div>

> **“My boss just booked another 5 pm meeting.”**
>
> A parrot took your meeting. Its only line is “Let’s wrap this up.”
>
> **EAR → EOD** · Sundown Bay. Write tomorrow’s list in the sand. The tide will check everything off.

## Three ways to leave Earth

- **[Flight of the day](https://zwenpeng.github.io/orbitaway/?lang=en#daily)** gives everyone on the same calendar date the same flight. Nine consecutive days cover all nine planets.
- **[Orbital lounge](https://zwenpeng.github.io/orbitaway/?lang=en#lounge)** offers a one, three or five minute break. Each world has its own three prompts and optional synthesized sound. The clock runs in the background. Closing the lounge ends the session. Finish to add a gold star to your passport.
- **[Space post](https://zwenpeng.github.io/orbitaway/?lang=en#postcard)** puts your own message on a 1200 × 900 illustrated postcard. Save a PNG or use your device’s share sheet where supported. The main ticket's QR code lets someone join your trip.

## Bring a friend

1. Write a worry in English or Chinese, or pick a flight from the departures board.
2. Swap individual stops without changing your seat. Save a **1080 × 1840** illustrated PNG with your boarding pass, three stops, a local law and a souvenir.
3. Send the picture or the invitation link. A friend can scan the QR code and take seat B on the same flight. [Try a companion pass for Quilt Nebula](https://zwenpeng.github.io/orbitaway/?lang=en#join/ZZZ/2e1d).
4. Bookmark the ticket to reopen your exact pass from the passport. Edits update the bookmark. Earlier invitations keep their original choices, so share a new link after editing.

[![All nine routes, from a sunset tram to a carnival among the stars](assets/atlas.webp)](https://zwenpeng.github.io/orbitaway/)

## Inside the travel agent

[808 short examples](models/examples.mjs) teach a small multinomial logistic regression classifier which of nine routes to suggest. [Training](scripts/train.mjs) runs during the build. [Inference](src/router.js) uses sparse word and character features on your device. A second theme can change your souvenir. Weak signals trigger a mystery flight.

[Travel stories](src/worlds.js) are written in advance. A ticket ID selects the initial stops and a few phrases trigger [special replies](src/flight.js). There is no LLM call, account, analytics script or API key. The model can miss irony, slang and mixed feelings. These are fictional trips for fun.

Your worry stays in page memory. The host serves static files. Local storage holds visited planets, rest stars and ticket settings you bookmark. If storage is blocked these last only for this session. Clearing the passport removes all three.

Names and notes on a postcard are visible on the image. Drafts are discarded on close. Invitations carry the destination, ticket ID and optional stop choices after `#`. Anyone with an invitation can infer the travel theme and claim the same fictional seat. The QR on seat B’s card opens the homepage.

## Run it

Use Node.js 22 or newer. From a clone of this repository, run the following commands.

```sh
npm ci --ignore-scripts
npm start
```

Open [localhost](http://127.0.0.1:4186). The server builds the site at startup. Run `npm run build` after an edit to refresh `dist/`.

| Command | Result |
| --- | --- |
| `npm test` | Routing examples, invitation parsing, seat pairs and rerouting |
| `npm run test:browser` | Chrome layout, export, QR, privacy and invite checks against the running server |
| `npm run offline` | Creates a self-contained `output/OrbitAway.html` |
| `npm run test:offline` | Builds the file and tests tickets, postcards, the lounge and bookmarks in Chrome with networking disabled |

The GitHub Pages workflow tests and deploys the static directory. For your own deployment, update the public URL in [assets.js](src/assets.js), the poster footer, page metadata and QR test. Downloading and printing work offline. Following an invite opens the live site.

## Where should we fly next?

[Suggest a planet](https://github.com/Zwenpeng/orbitaway/issues/new?template=planet.yml) with one absurd local law. Contributions to the bilingual stories, examples and routing tests are welcome. Please use made-up situations in public issues.

[MIT](LICENSE) · [Art, fonts and credits](NOTICE.txt)
