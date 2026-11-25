# Getting real data into the dashboard

The dashboard (`solar_fleet_dashboard.html`) shows simulated values until you give it real data.
There are four ways to do that. Start with option 3 — it needs nothing but the file itself.

| Option | What it is | Needs | Data freshness |
|---|---|---|---|
| **3 — File import** (recommended) | Export CSV/Excel in the portal, load it into the dashboard | Nothing | As fresh as your last export |
| **1 — Cloudflare relay** | A free relay that fetches live data for the dashboard | Free Cloudflare account + API key from the portal | Live |
| **4 — Netlify** | Hosts the dashboard *and* the relay from this GitHub repository | Free Netlify account + API key from the portal | Live |
| **2 — Azure relay** | The same relay inside a company Azure subscription | Azure subscription (usually IT) + API key | Live |

Why a relay at all? Browsers do not let a web page read data from another website unless that website allows it,
and the manufacturer portals do not. A relay is a small program on a server that fetches the data on the page's
behalf and hands it back. Servers are not bound by that browser rule.

---

## Option 3 — File import (no keys, no relay)

1. In the manufacturer portal, export the production data as CSV or Excel.
   - Fronius Solar.web: *Analyse* or *Reports* → export.
   - FoxESS Cloud: plant → *Analysis* → download button next to the date.
2. In the dashboard open the installation and press **Import data** (also on the Configuration tab).
3. Choose the file. The dashboard finds the date column and suggests the production column and its unit.
   Check the preview line (number of days, total energy) against the portal, then press **Import**.

What happens with the data:

- Daily files (one value per day) and intraday files (5-minute, 15-minute, hourly values) both work.
- Imported days replace the simulation for that installation. Days you have not imported show as zero;
  you can switch that to "fill with simulation" on the Configuration tab.
- The data stays in this browser. Use *Export JSON* on the Configuration tab to pass it to a colleague.
- The energy-flow diagram and "live power" need live data; with file import they show the imported curve only.
- Performance ratio is not shown for imported data, because the files contain no irradiation measurement.

---

## Option 1 — Cloudflare relay (free, no installation)

1. Create a free account at <https://dash.cloudflare.com/sign-up>.
2. Go to **Workers & Pages** → **Create** → **Worker** (the "Hello World" starter) → **Deploy**.
3. Press **Edit code**, delete everything in the editor, paste the content of
   [`proxy/cloudflare-worker.js`](proxy/cloudflare-worker.js), press **Deploy**.
4. Copy the worker address shown at the top, for example `https://solar-relay.yourname.workers.dev`.
5. In the dashboard: *Configuration → Data engine → CORS proxy URL*, enter the address followed by `/?url=`:

   ```
   https://solar-relay.yourname.workers.dev/?url=
   ```

6. Enter the API key and plant IDs for each manufacturer (each account card says where to find them),
   press **Test connection**, then **Poll live APIs now**.

The menu names in Cloudflare change from time to time; look for "Workers" and "Create".

## Option 4 — Netlify (free; hosts dashboard and relay together)

1. Create a free account at <https://app.netlify.com/signup> and sign in with GitHub.
2. **Add new site** → **Import an existing project** → **GitHub** → choose this repository → **Deploy**.
   No settings need changing; `netlify.toml` in this repository tells Netlify what to do.
3. Open the site address Netlify shows, for example `https://solar-fleet.netlify.app`. That is your dashboard.
4. In the dashboard: *Configuration → Data engine → CORS proxy URL*, enter:

   ```
   /proxy?url=
   ```

   (If you open the dashboard from somewhere else, such as SharePoint, enter the full address:
   `https://solar-fleet.netlify.app/proxy?url=`.)
5. Enter API keys and plant IDs as in option 1, step 6.

**Before you use Netlify, know this:** a Netlify site on the free plan is public. Anyone who has the address can
open the dashboard, including the sample fleet with the real plant names in it. Your API keys are not in the
page (they stay in your browser), but the page itself is visible. The configuration password does not change that.

## Option 2 — Azure Function (inside a company subscription)

Needs an Azure subscription with the right to create a Function App, which usually means IT.

1. Create a **Function App**: runtime *Node.js 18* or newer, plan *Consumption*.
2. Add a function named `proxy` with the two files from
   [`proxy/azure-function/proxy/`](proxy/azure-function/proxy/) (`index.js` and `function.json`).
3. The relay address is `https://<your-app>.azurewebsites.net/api/proxy?url=` — enter it as CORS proxy URL.

---

## What the relay can and cannot do

- It only forwards requests to the manufacturer addresses listed at the top of each relay file.
  A new manufacturer needs its address added there.
- It stores nothing. Your API keys pass through it on every request, so use a relay you control.
- It does not log in with user name and password. The manufacturers only release data for an API key
  (FoxESS, SolarEdge, SolaX), an access key pair (Fronius) or a registered application (SMA).

## What has been tested

- File import: daily CSV (German number format) and 5-minute Excel, checked against known totals.
- Relays: all three checked for forwarding, the allowed-address list and browser pre-flight requests;
  the Cloudflare code was also run end to end with the dashboard against a simulated manufacturer.
- Not tested: real Cloudflare, Netlify or Azure deployments, and real manufacturer accounts.
  The file layouts of the real portal exports were not available, so the importer detects columns
  instead of expecting a fixed layout.
