# US ↔ Canada Price Compare

A small, dependency-free web app for comparing a US price against a Canadian price.

- **Exchange rate** — fetches the latest USD→CAD rate (Bank of Canada, with a fallback source) or lets you type your own.
- **Sales tax (optional)** — switch tax on or off. When on, pick a US state and/or a Canadian province; the rate is pre-filled and can be edited (e.g. to add US city/county tax).
- **Result** — shows both totals in both currencies and tells you which side is cheaper and by how much.

## Use

Open `index.html` in a browser. No build step. Your inputs are remembered in the browser's local storage.

## Notes on tax rates

- Canadian rates are combined GST/HST + PST/QST per province.
- US rates are **state-level base rates only**. Most states also have local (city/county) taxes, so edit the rate for your exact location.
- Rates live in `rates.js`; check them against official sources before relying on them.
