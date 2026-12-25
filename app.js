const $ = (id) => document.getElementById(id);
const FIELDS = ["rate", "usPrice", "caPrice", "state", "province", "usTax", "caTax"];
const KEY = "price-compare-v1";

function fillSelect(sel, data) {
  for (const [code, [name]] of Object.entries(data)) sel.add(new Option(name, code));
}
fillSelect($("state"), STATES);
fillSelect($("province"), PROVINCES);

const num = (id) => { const v = parseFloat($(id).value); return isFinite(v) && v >= 0 ? v : 0; };
const money = (v, cur) => v.toLocaleString("en-CA", { style: "currency", currency: cur, currencyDisplay: "code" });

function save() {
  const s = { taxOn: $("taxOn").checked };
  for (const f of FIELDS) s[f] = $(f).value;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

function load() {
  // First-visit defaults: Michigan vs Ontario, sales tax on.
  let s = {
    taxOn: true,
    state: "MI", usTax: STATES.MI[1],
    province: "ON", caTax: PROVINCES.ON[1],
  };
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  for (const f of FIELDS) if (s[f] != null) $(f).value = s[f];
  $("taxOn").checked = !!s.taxOn;
  return s;
}

function render() {
  const taxOn = $("taxOn").checked;
  document.body.classList.toggle("tax-on", taxOn);
  const rate = num("rate"), us = num("usPrice"), ca = num("caPrice");
  const out = $("result");
  if (!rate || (!us && !ca)) {
    out.innerHTML = '<p class="muted">Enter a price and an exchange rate to compare.</p>';
    return;
  }
  const usTax = taxOn ? us * num("usTax") / 100 : 0;
  const caTax = taxOn ? ca * num("caTax") / 100 : 0;
  const usTotal = us + usTax, caTotal = ca + caTax;       // native currencies
  const usInCad = usTotal * rate, caInUsd = caTotal / rate;

  const row = (label, u, c, cls = "") =>
    `<tr class="${cls}"><td>${label}</td><td>${u}</td><td>${c}</td></tr>`;
  let html = `<table><tr><th></th><th>US</th><th>Canada</th></tr>` +
    row("Price", money(us, "USD"), money(ca, "CAD"));
  if (taxOn) html += row("Tax", money(usTax, "USD"), money(caTax, "CAD")) +
    row("Total", money(usTotal, "USD"), money(caTotal, "CAD"));
  html += row("In CAD", money(usInCad, "CAD"), money(caTotal, "CAD"), "total") +
    row("In USD", money(usTotal, "USD"), money(caInUsd, "USD"), "total") + `</table>`;

  if (us && ca) {
    const diff = Math.abs(usInCad - caTotal);
    if (diff < 0.005) html += `<p class="verdict">Same price on both sides.</p>`;
    else {
      const usCheaper = usInCad < caTotal;
      const pct = diff / Math.max(usInCad, caTotal) * 100;
      html += `<p class="verdict"><b>${usCheaper ? "US" : "Canada"} is cheaper</b> by ` +
        `${money(diff, "CAD")} (${money(diff / rate, "USD")}) — ${pct.toFixed(1)}% less` +
        `${taxOn ? " after tax" : ""}.</p>`;
    }
  }
  out.innerHTML = html;
}

async function fetchRate() {
  const status = $("rateStatus");
  status.textContent = "Fetching latest rate…";
  const sources = [
    async () => {
      const r = await fetch("https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1");
      const o = (await r.json()).observations[0];
      return [parseFloat(o.FXUSDCAD.v), `Bank of Canada, ${o.d}`];
    },
    async () => {
      const r = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=CAD");
      const j = await r.json();
      return [j.rates.CAD, `Frankfurter (ECB), ${j.date}`];
    },
  ];
  for (const src of sources) {
    try {
      const [rate, label] = await src();
      if (!(rate > 0)) throw new Error("bad rate");
      $("rate").value = rate;
      status.textContent = `Source: ${label}. You can edit the rate.`;
      save(); render();
      return;
    } catch {}
  }
  status.textContent = "Couldn't fetch a rate — enter one manually.";
}

$("state").addEventListener("change", (e) => {
  $("usTax").value = e.target.value ? STATES[e.target.value][1] : "";
});
$("province").addEventListener("change", (e) => {
  $("caTax").value = e.target.value ? PROVINCES[e.target.value][1] : "";
});
document.addEventListener("input", () => { save(); render(); });
document.addEventListener("change", () => { save(); render(); });
$("refresh").addEventListener("click", fetchRate);

const saved = load();
render();
if (!saved.rate) fetchRate();
$("rate").addEventListener("input", () => { $("rateStatus").textContent = "Manual rate."; });
