<div align="center">

# OrbitAway · 请假宇宙

**Take a break from Earth.**

Turn a worry into a little illustrated planet. Meet a cat at customs, change your itinerary and open a letter from another life.

**[Build a planet together ↗](https://zwenpeng.github.io/orbitaway/?lang=en#together)** · **[Get a boarding pass ↗](https://zwenpeng.github.io/orbitaway/?lang=en)** · **[中文体验](https://zwenpeng.github.io/orbitaway/?lang=zh)** · [中文说明](README.zh-CN.md) · [Offline HTML](https://github.com/Zwenpeng/orbitaway/releases/latest/download/OrbitAway.html)

[![My universe · a private sky in OrbitAway](docs/universe-en.jpg)](https://zwenpeng.github.io/orbitaway/?lang=en#sky/tUze9CAAFxcg2SUAU4cNTgoAj_c7vxAALix4igUA2qG7Xh8AzGrOoS8A)

**[Watch the v1.1 Chinese short film · 1:05](https://zwenpeng.github.io/orbitaway/watch.html)** · [Download the 1080p film](https://github.com/Zwenpeng/orbitaway/releases/download/v1.1.0/OrbitAway-zh.mp4) · [Claim seat 14B from the film](https://zwenpeng.github.io/orbitaway/?lang=en#join/ZZZ/qglc/2)

[Classic routes in action](docs/demo-en.gif) · [DeepSeek & Ollama](#ai) · [V2 verification notes](docs/v2.md)

</div>

> **“My boss just booked another 5 pm meeting.”**
>
> A parrot took your meeting. Its only line is “Let’s wrap this up.”
>
> **EAR → EOD** · Sundown Bay. Write tomorrow’s list in the sand. The tide will check everything off.

## 3.5 · Every departure is the birth of a planet

**[Explore a shared sky](https://zwenpeng.github.io/orbitaway/?lang=en#sky/tUze9CAAFxcg2SUAU4cNTgoAj_c7vxAALix4igUA2qG7Xh8AzGrOoS8A)** · [12-second example film](https://github.com/Zwenpeng/orbitaway/releases/download/v3.5.0/OrbitAway-First-Light.mp4) · [Mobile](docs/mobile-en.jpg) · [Release and deployment guide](docs/v3.5.md)

1. Pick “Thesis due”, meet the customs cat and save your [first planet](docs/studio-en.jpg).
2. Open **My universe**, drag to orbit and pinch or scroll to zoom. Plant a meadow, compare editions and revisit a saved moment. Save three worlds to discover an extra minute.
3. Seal a time letter. Open the app on or after the chosen local date to read it. Stamped returns count towards a yearbook with links to the original tickets.
4. Select up to 12 worlds in Cinema. Export a poster, looping GIF or a short film with an optional score. Share a visual-only interactive map with a friend.

![An atlas of saved trips](docs/atlas-en.jpg)

No sign-in required. Back up your guest profile before clearing browser data or switching devices. A lightweight map and searchable list work without WebGL.

## 2.5 · One view, one wish, two seats

[![Pair flight scenery picker](docs/duo-en.jpg)](https://zwenpeng.github.io/orbitaway/?lang=en#together)

Send a friend a landscape. They return a wish. Approve the reply and send them their boarding pass. Use the same browser for each step within 24 hours. Each person gets an adjacent seat, a shared itinerary and a square portrait. Letters stay private. The local classifier can suggest an option without putting your story in the link.

- **Public demo** uses signed link exchange. No registration or paid model. **Offline** supports pass-and-play.
- **Local server** adds live rooms and an optional private account archive. On loopback, use two browser profiles on one computer. Generate a separate account access key, keep it private, and manually choose what to sync. Profile, planets, letters and classic tickets are separate choices. Guest copies stay on the device.
- **Self-hosting** requires persistent storage and HTTPS for remote live access. Email and GitHub sign-in adapters require operator credentials and have only been tested with simulated provider responses. [Deployment and testing notes in Chinese](docs/v2.5.md).

## Try the new studio

Choose **My planet → Thesis due → Create my planet**. Leave your red pen at customs and watch the lighthouse on Draft Nineteen. Swap the afternoon stop before you open your mail. The letter remembers your choice. Save the planet and letter to reopen both without calling a model.

On-device mode combines original stories and seeded Canvas scenery in four environments. Names, colors and itineraries can repeat. Personal posters and postcards link back to the homepage. Choose **Classic routes** to invite a seatmate.

## Three ways to leave Earth

- **[Flight of the day](https://zwenpeng.github.io/orbitaway/?lang=en#daily)** gives everyone on the same calendar date the same flight. Nine consecutive days cover all nine planets.
- **[Orbital lounge](https://zwenpeng.github.io/orbitaway/?lang=en#lounge)** offers a one, three or five minute break. Each world has its own three prompts and optional synthesized sound. The clock runs in the background. Closing the lounge ends the session. Finish to add a gold star to your passport.
- **[Space post](https://zwenpeng.github.io/orbitaway/?lang=en#postcard)** puts your own message on a 1200 × 900 illustrated postcard. Save a PNG or use your device’s share sheet where supported. The main ticket's QR code lets someone join your trip.

## Bring a friend

1. Select **Classic routes**. Write a worry in English or Chinese, or pick a flight from the departures board.
2. Swap individual stops without changing your seat. Save a **1080 × 1840** illustrated PNG with your boarding pass, three stops, a local law and a souvenir.
3. Send the picture or the invitation link. A friend can scan the QR code and take seat B on the same flight. [Try a companion pass for Quilt Nebula](https://zwenpeng.github.io/orbitaway/?lang=en#join/ZZZ/2e1d).
4. Bookmark the ticket to reopen your exact pass from the passport. Edits update the bookmark. Earlier invitations keep their original choices, so share a new link after editing.

[![All nine routes, from a sunset tram to a carnival among the stars](assets/atlas.webp)](https://zwenpeng.github.io/orbitaway/)

## Inside the travel agent

[808 short examples](models/examples.mjs) teach a small multinomial logistic regression classifier which of nine routes to suggest. [Training](scripts/train.mjs) runs during the build. [Inference](src/router.js) uses sparse word and character features on your device. A second theme can change your souvenir. Weak signals trigger a mystery flight.

[Travel stories](src/worlds.js) are written in advance. A ticket ID selects the initial stops and a few phrases trigger [special replies](src/flight.js). The public demo and offline file work without an account, analytics or API key. The model can miss irony, slang and mixed feelings. These are fictional trips for fun.

By default, check-in text stays in memory. Classic tickets use localStorage. IndexedDB holds your profile, saved planets, route changes and selected mail. Use the avatar for a plain JSON backup, preview and merge, or local deletion. Browser profiles and origins are separate. Storage failures may leave only the current session. Check generated stories and backups for private details before sharing.

<a id="ai"></a>

## Optional text models

Run the local app below, or double-click **OrbitAway.cmd** on Windows with Node.js 22.13+. Click the sliders next to the avatar. Pick DeepSeek, paste a personal key and connect. Select a model from the live list or keep the default. Choose Ollama to use an installed local model. The public site and single file never ask for keys.

Review each request before sending it. Sending the original worry is optional and off by default. Cloud calls may incur charges, including failed or cancelled requests. Keys stay in the loopback service’s memory until disconnected, timed out or stopped. [Setup, experimental providers and known limitations](docs/v2.md).

Names and notes on a postcard are visible on the image. Drafts are discarded on close. Invitations carry the destination, ticket ID and optional stop choices after `#`. Anyone with an invitation can infer the travel theme and claim the same fictional seat. The QR on seat B’s card opens the homepage.

## Run it

Use Node.js 22.13 or newer. From a clone of this repository, run the following commands.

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
