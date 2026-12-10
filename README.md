# hamaji-tools

A collection of small browser tools in one app.

**Live site:** https://mhamaji.github.io/hamaji-tools/

## Tools

- **[Curve Fitting](https://mhamaji.github.io/hamaji-tools/#/curve-fitting)**: plot points and fit linear, quadratic, exponential or logarithmic curves.
- **[Notes](https://mhamaji.github.io/hamaji-tools/#/notes)**: quick plain-text notes.
- **[HTTP Client](https://mhamaji.github.io/hamaji-tools/#/http-client)**: build and send HTTP requests, with saved requests and history.

All tools save their data in your browser's local storage. The app has no backend: the HTTP Client sends requests straight from your browser to the URLs you enter.

## Development

```sh
npm install
npm run dev      # start the dev server
npm run build    # production build in dist/
```

To add a tool, create `src/tools/<id>/` and add an entry to `src/tools/index.js`.

## Deployment

Every push to `main` builds the app and deploys it to GitHub Pages (see `.github/workflows/deploy.yml`).
