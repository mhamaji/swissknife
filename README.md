# hamaji-tools

A collection of small browser tools in one app.

**Live site:** https://mhamaji.github.io/hamaji-tools/

## Tools

- **[Curve Fitting](https://mhamaji.github.io/hamaji-tools/#/curve-fitting)**: plot points and fit linear, quadratic, exponential or logarithmic curves.
- **[Notes](https://mhamaji.github.io/hamaji-tools/#/notes)**: quick plain-text notes.

Both tools save their data in your browser's local storage. Nothing is sent to a server.

## Development

```sh
npm install
npm run dev      # start the dev server
npm run build    # production build in dist/
```

To add a tool, create `src/tools/<id>/` and add an entry to `src/tools/index.js`.

## Deployment

Every push to `main` builds the app and deploys it to GitHub Pages (see `.github/workflows/deploy.yml`).
