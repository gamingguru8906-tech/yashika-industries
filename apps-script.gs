/**
 * Yashika Industries — Google Sheets backend (Google Apps Script Web App)
 *
 * This is the whole backend. The site talks to it over JSONP, so it works from
 * any static host (Vercel, GitHub Pages) with no server and no CORS setup.
 *
 * ── SETUP (once, ~4 minutes) ────────────────────────────────────────────────
 * 1. Create a new Google Sheet. Name it e.g. "Yashika Industries — Yard Office".
 * 2. Extensions ▸ Apps Script. Delete the sample code, paste this whole file.
 * 3. Run the function `setup` once (▸ Run). Approve the permission prompt.
 *    It creates three tabs with headers and seed rows: RateCard, Dispatch, Enquiries.
 * 4. Deploy ▸ New deployment ▸ type "Web app".
 *       Execute as:      Me
 *       Who has access:  Anyone            ← required, or the site cannot read it
 *    Deploy, then copy the Web app URL (it ends in /exec).
 * 5. Paste that URL into the site: footer ▸ "Connect data source"
 *    (or set window.YASHIKA_ENDPOINT in index.html — see README.md).
 *
 * After ANY edit to this file: Deploy ▸ Manage deployments ▸ edit ▸ New version.
 *
 * ── WHAT THE SHEET DRIVES ───────────────────────────────────────────────────
 * RateCard  → the live rate card, the quote calculator's prices, min load, lead time
 * Dispatch  → the "On the dock this week" table on the site
 * Enquiries → every RFQ submitted from the site is appended here, with a reference no.
 *
 * Edit a cell in the sheet and the site follows on its next poll (15s default).
 */

var RATE_SHEET = 'RateCard';
var DISPATCH_SHEET = 'Dispatch';
var ENQUIRY_SHEET = 'Enquiries';

/* ── entry points ─────────────────────────────────────────────────────────── */

function doGet(e) { return handle(e); }
function doPost(e) { return handle(e); }

function handle(e) {
  var p = (e && e.parameter) || {};
  var action = p.action || 'bootstrap';
  var out;
  try {
    if (action === 'bootstrap') {
      out = { ok: true, rateCard: readRateCard(), dispatch: readDispatch(), serverTime: new Date().toISOString() };
    } else if (action === 'enquiry') {
      out = { ok: true, ref: saveEnquiry(p) };
    } else if (action === 'ping') {
      out = { ok: true, serverTime: new Date().toISOString() };
    } else {
      out = { ok: false, error: 'unknown action: ' + action };
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  return reply(out, p.callback);
}

function reply(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/* ── reads ────────────────────────────────────────────────────────────────── */

function rows(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return [];
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  var head = values[0].map(function (h) { return String(h).trim(); });
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    if (String(r.join('')).trim() === '') continue;
    var o = {};
    for (var j = 0; j < head.length; j++) if (head[j]) o[head[j]] = r[j];
    out.push(o);
  }
  return out;
}

function readRateCard() {
  return rows(RATE_SHEET).map(function (r) {
    return {
      key: String(r.key || '').trim().toLowerCase(),
      label: String(r.label || ''),
      unit: String(r.unit || ''),
      rateLow: Number(r.rateLow) || 0,
      rateHigh: Number(r.rateHigh) || 0,
      minLoad: String(r.minLoad || ''),
      leadTime: String(r.leadTime || '')
    };
  }).filter(function (r) { return r.key; });
}

function readDispatch() {
  return rows(DISPATCH_SHEET)
    .filter(function (r) { return String(r.show).toLowerCase() !== 'no'; })
    .map(function (r) {
      return { load: String(r.load || ''), dest: String(r.destination || ''), status: String(r.status || '') };
    })
    .slice(0, 8);
}

/* ── write ────────────────────────────────────────────────────────────────── */

function saveEnquiry(p) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(ENQUIRY_SHEET) || ss.insertSheet(ENQUIRY_SHEET);
  if (sh.getLastRow() === 0) sh.appendRow(ENQUIRY_HEADERS);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ref = 'YI-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyMMdd') + '-' + padded(sh.getLastRow());
    sh.appendRow([
      new Date(), ref,
      p.product || '', p.productKey || '',
      Number(p.volume) || 0, p.unit || '',
      p.frequency || '', p.destination || '',
      p.organisation || '', p.contact || '', p.phone || '', p.email || '',
      Number(p.rateLow) || 0, Number(p.rateHigh) || 0,
      Number(p.estLow) || 0, Number(p.estHigh) || 0,
      p.notes || '', 'New', p.source || ''
    ]);
    return ref;
  } finally {
    lock.releaseLock();
  }
}

function padded(n) { var s = String(n); while (s.length < 4) s = '0' + s; return s; }

var ENQUIRY_HEADERS = ['timestamp', 'ref', 'product', 'productKey', 'volume', 'unit', 'frequency',
  'destination', 'organisation', 'contact', 'phone', 'email', 'rateLow', 'rateHigh',
  'estLow', 'estHigh', 'notes', 'status', 'source'];

/* ── one-time setup ───────────────────────────────────────────────────────── */

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var rc = ss.getSheetByName(RATE_SHEET) || ss.insertSheet(RATE_SHEET);
  rc.clear();
  rc.getRange(1, 1, 5, 7).setValues([
    ['key', 'label', 'unit', 'rateLow', 'rateHigh', 'minLoad', 'leadTime'],
    ['eggs', 'Table eggs', 'eggs / month', 5.4, 6.2, '1 lakh eggs', '2–4 working days'],
    ['husk', 'Rice husk', 'tonnes / month', 3200, 4100, '20 tonnes', '3–6 working days'],
    ['para', 'Para katti', 'tonnes / month', 4800, 6400, '10 tonnes', '4–7 working days'],
    ['agri', 'Agri commodities', 'tonnes / month', 22000, 31000, '5 tonnes', '5–10 working days']
  ]);
  rc.getRange(1, 1, 1, 7).setFontWeight('bold');
  rc.setFrozenRows(1);

  var dp = ss.getSheetByName(DISPATCH_SHEET) || ss.insertSheet(DISPATCH_SHEET);
  dp.clear();
  dp.getRange(1, 1, 5, 4).setValues([
    ['load', 'destination', 'status', 'show'],
    ['Table eggs · 4 lakh', 'Nagpur distributor', 'Loading', 'yes'],
    ['Rice husk · 120 t', 'Boiler house, Bhilai', 'In transit', 'yes'],
    ['Para katti · 60 t', 'Dairy, Ahmedabad', 'Scheduled', 'yes'],
    ['Sortex rice · 40 t', 'Institutional tender, Odisha', 'Sampling', 'yes']
  ]);
  dp.getRange(1, 1, 1, 4).setFontWeight('bold');
  dp.setFrozenRows(1);

  var en = ss.getSheetByName(ENQUIRY_SHEET) || ss.insertSheet(ENQUIRY_SHEET);
  if (en.getLastRow() === 0) {
    en.appendRow(ENQUIRY_HEADERS);
    en.getRange(1, 1, 1, ENQUIRY_HEADERS.length).setFontWeight('bold');
    en.setFrozenRows(1);
  }

  return 'Sheets ready. Now Deploy ▸ New deployment ▸ Web app (Anyone).';
}

/**
 * Optional: email the yard office whenever an enquiry lands.
 * Add your address, then call this from saveEnquiry (or set an installable
 * onChange trigger on the Enquiries sheet).
 */
function notify(ref, p) {
  var to = ''; // e.g. 'sales@yashikaindustries.in'
  if (!to) return;
  MailApp.sendEmail({
    to: to,
    subject: 'New bulk enquiry ' + ref + ' — ' + (p.product || ''),
    body: [
      'Reference: ' + ref,
      'Product: ' + p.product,
      'Volume: ' + p.volume + ' ' + p.unit,
      'Commitment: ' + p.frequency,
      'Destination: ' + p.destination,
      'Firm: ' + p.organisation,
      'Contact: ' + p.contact + ' · ' + p.phone + ' · ' + p.email,
      'Notes: ' + p.notes
    ].join('\n')
  });
}
