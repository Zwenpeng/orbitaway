<div align="center">

# OrbitAway · 请假宇宙

**Take a break from Earth.**

Tell a tiny travel agent about your day. Get a boarding pass for another planet and save the next seat for a friend.

**[Get a boarding pass ↗](https://zwenpeng.github.io/orbitaway/?lang=en)** · **[中文体验](https://zwenpeng.github.io/orbitaway/?lang=zh)** · [中文说明](README.zh-CN.md) · [Offline HTML](https://github.com/Zwenpeng/orbitaway/releases/latest/download/OrbitAway.html)

[![A 5 pm meeting turns into an illustrated flight to Sundown Bay](docs/demo-en.gif)](https://zwenpeng.github.io/orbitaway/?lang=en)

</div>

> **“My boss just booked another 5 pm meeting.”**
>
> A parrot took your meeting. Its only line is “Let’s wrap this up.”
>
> **EAR → EOD** · Sundown Bay. Write tomorrow’s list in the sand. The tide will check everything off.

## Bring a friend

1. Write a worry in English or Chinese, or pick a flight from the departures board.
2. Save a **1080 × 1840** illustrated PNG with your boarding pass, three stops, a local law and a souvenir.
3. Send the picture or the invitation link. A friend can scan the QR code and take seat B on the same flight. [Try a companion pass for Quilt Nebula](https://zwenpeng.github.io/orbitaway/?lang=en#join/ZZZ/2e1d).
4. Collect nine passport stamps in your browser. Each planet has eight combinations of stops.

[![All nine routes, from a sunset tram to a carnival among the stars](assets/atlas.webp)](https://zwenpeng.github.io/orbitaway/)

## Inside the travel agent

[592 short examples](models/examples.mjs) teach a small multinomial logistic regression classifier which of nine routes to suggest. [Training](scripts/train.mjs) runs during the build. [Inference](src/router.js) uses sparse word and character features on your device. A second theme can change your souvenir. Weak signals trigger a mystery flight.

[Travel stories](src/worlds.js) are written in advance. A random ticket ID selects the stops and a few phrases trigger [special replies](src/flight.js). There is no LLM call, account, analytics script or API key. The model can miss irony, slang and mixed feelings. These are fictional trips for fun.

Your message stays in page memory. The passport stores visited planet codes in local storage. The site host serves static files. Invitations contain a destination and a random ID after `#`, so anyone with the link or poster can claim the same seat and infer the travel theme. No real reservation is made.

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
| `node test/offline.mjs` | Opens that file in Chrome with networking disabled |

The GitHub Pages workflow tests and deploys the static directory. For your own deployment, update the public URL in [assets.js](src/assets.js), the poster footer, page metadata and QR test. Downloading and printing work offline. Following an invite opens the live site.

## Where should we fly next?

[Suggest a planet](https://github.com/Zwenpeng/orbitaway/issues/new?template=planet.yml) with one absurd local law. Contributions to the bilingual stories, examples and routing tests are welcome. Please use made-up situations in public issues.

[MIT](LICENSE) · [Art, fonts and credits](NOTICE.txt)
