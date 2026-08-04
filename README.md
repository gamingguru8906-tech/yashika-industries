# Yashika Industries — website

A single-file, zero-dependency website with **Google Sheets as its database**. No server, no build step, no npm install. Deploy the folder to Vercel and it works.

```
index.html          ← the whole site (self-contained, 291 KB, works offline)
apps-script.gs      ← the backend: paste into your Google Sheet's Apps Script
vercel.json         ← static hosting config
```

The editable source lives in `Yashika Industries Site.dc.html`; `index.html` is the compiled single file. Edit the source, recompile, redeploy.

---

## 1. Set up the Google Sheet (once, ~4 minutes)

1. Create a Google Sheet — e.g. **Yashika Industries — Yard Office**.
2. **Extensions ▸ Apps Script.** Delete the sample code and paste all of `apps-script.gs`.
3. Run the `setup` function once (▸ Run) and approve the permission prompt. It creates three tabs:

   | Tab | What it does |
   | --- | --- |
   | **RateCard** | Drives the live rate card **and the quote calculator's prices**, minimum loads and lead times |
   | **Dispatch** | Drives the "On the dock this week" table |
   | **Enquiries** | Every RFQ submitted from the site is appended here with a reference number |

4. **Deploy ▸ New deployment ▸ Web app.**
   - Execute as: **Me**
   - Who has access: **Anyone** ← required, or the site cannot read the sheet
5. Copy the **Web app URL** (it ends in `/exec`).

## 2. Point the site at the sheet

Open `index.html`, find this line near the top, and paste your URL:

```js
window.YASHIKA_ENDPOINT = "https://script.google.com/macros/s/AKfy.../exec";
```

Two alternatives, no rebuild needed:
- Click **"Connect data source"** in the site footer and paste the URL (stored in that browser only — good for testing).
- Append `?api=<your-url>` to the site address.

With no URL set, the site runs on built-in placeholder data and says so honestly on the page.

## 3. Deploy to GitHub + Vercel

```bash
git init
git add index.html apps-script.gs vercel.json README.md
git commit -m "Yashika Industries website"
git branch -M main
git remote add origin https://github.com/<you>/yashika-industries.git
git push -u origin main
```

Then on [vercel.com](https://vercel.com): **Add New ▸ Project ▸ Import** the repo. Framework preset **Other**, build command **empty**, output directory **`.`** — Vercel serves `index.html` directly. Deploy.

Every `git push` redeploys. Sheet edits need no deploy at all.

---

## How the real-time sync works

The site polls the Apps Script web app every **15 seconds** (`syncSeconds`) using JSONP, so there is no CORS configuration and no proxy:

- **Read** — `?action=bootstrap` returns the rate card and the dispatch board. The site re-prices the quote calculator from the returned rates, and the header badge shows `Live from the yard sheet · synced 4s ago`.
- **Write** — `?action=enquiry&...` appends a row to **Enquiries** and returns a reference like `YI-260803-0007`, which the site shows to the buyer.
- **Fallback** — if the sheet is unreachable the site keeps the last known values, switches the badge to *Sheet unreachable*, and never shows a broken state.

### Change prices without a developer
Edit `rateLow` / `rateHigh` in **RateCard**. Within 15 seconds the rate card, every spec sheet and the quotation all follow.

### Watch enquiries arrive
Keep the **Enquiries** tab open. New rows appear at the bottom with a `status` column you can work through (`New` → `Quoted` → `Won`). To get an email on each one, fill in the `to` address in `notify()` in `apps-script.gs`.

---

## Still placeholder — replace before going live

- **Phone, WhatsApp number, email, full postal address** (footer, and the WhatsApp link)
- **Certifications** — ISO / FSSAI / GSTIN badges currently read *pending*
- **All rates** in RateCard — indicative figures, not a real rate card
- **Specifications** — moisture, ash, calorific value, bale weights are plausible placeholders
- **Photography** — every image is an empty slot; drop real photos of the grading floor, husk screens, bale stacks and weighbridge

The site states plainly that rates are indicative and not an offer. Keep that line until a lawyer says otherwise.

## Recompiling after a design change

Edit `Yashika Industries Site.dc.html`, then rebuild the single-file `index.html` from it (the design tool's *Save as standalone HTML*). Don't hand-edit `index.html` beyond the endpoint line — it is generated.
