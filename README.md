# sommerlabs.de

The public landing page for **Blubb**, a screen-time coach for iOS.

Static HTML, CSS and JavaScript. No build step, no dependencies, no tracking, no forms.

## Do not edit this repository directly

These files are generated from the `web/` directory of the (private) `blubb` repository, which is the
source of truth. Edit them there and run `./scripts/publish-web.sh`, or the next publish will
overwrite whatever was changed here.

## Local preview

```bash
python3 -m http.server 8899
```

Then open <http://localhost:8899>. The clarity slider runs a port of the app's real Swift formula, and
a parity check asserts it against the same cases as the Swift test suite on every page load — see the
browser console.
