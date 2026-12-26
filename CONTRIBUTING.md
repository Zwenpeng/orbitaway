# Contributing to OrbitAway

Use fictional travel stories and invented names in examples, issues and screenshots. Keep credentials, user letters, database files and private backups out of Git.

1. Install Node 24 and Chrome. Run `npm ci --ignore-scripts`.
2. Start small with a bilingual story in [worlds.js](src/worlds.js) or add a fictional test case. Keep public route codes and old invitation links stable.
3. Run `npm test`, start a disposable local server with `npm start`, then run `npm run test:browser` and `npm run test:offline` in another terminal.
4. For scene changes, include desktop and narrow screenshots, check reduced motion and run `npm run test:performance`. State the browser, device and verification limits. Credit any assets and include license terms.

See [the release guide](docs/v3.5.md) for data formats and operating modes.
