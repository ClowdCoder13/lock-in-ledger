/**
 * Lock-In Ledger — Apps Script backend.
 *
 * Bind this script to the Google Sheet that will act as the ledger's
 * database (Extensions > Apps Script from inside the Sheet). It exposes a
 * tiny JSON API over three tabs — Config, Log, Meta — that mirror the
 * columns the app previously wrote to a local .xlsx file. The frontend does
 * a full-state GET on load and a full-state POST on every save, exactly
 * like it used to rebuild the whole workbook on every save.
 *
 * SETUP:
 * 1. Change SECRET below to a random string only you know.
 * 2. Deploy > New deployment > type "Web app".
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 3. Copy the deployment URL — that's ENDPOINT for the frontend's connect form.
 * 4. Re-deploy (Manage deployments > edit > new version) any time you edit
 *    this file, or the frontend keeps hitting the old code.
 */

const SECRET = 'REPLACE_WITH_YOUR_OWN_SECRET';

function doGet(e) {
  if (e.parameter.key !== SECRET) return jsonOut({ error: 'unauthorized' });
  if (e.parameter.action === 'load') return jsonOut(loadState());
  return jsonOut({ error: 'unknown action' });
}

function doPost(e) {
  if (e.parameter.key !== SECRET) return jsonOut({ error: 'unauthorized' });
  if (e.parameter.action === 'save') {
    const payload = JSON.parse(e.postData.contents);
    saveState(payload);
    return jsonOut({ ok: true });
  }
  return jsonOut({ error: 'unknown action' });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  return sh;
}

/* ---------- load ---------- */

function loadState() {
  const habits = readHabits();
  return {
    habits: habits,
    settings: readSettings(),
    logs: readLogs(habits)
  };
}

function readHabits() {
  const sh = getSheet('Config');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  return values.slice(1)
    .filter(function (r) { return r[0] !== '' && r[0] !== undefined; })
    .map(function (r) {
      const h = { id: String(r[0]), name: String(r[1]), type: String(r[2]) };
      if (r[3] !== '' && r[3] !== undefined) h.unit = r[3];
      if (r[4] !== '' && r[4] !== undefined) h.goal = Number(r[4]);
      if (r[5] !== '' && r[5] !== undefined) h.points = Number(r[5]);
      if (r[6] !== '' && r[6] !== undefined) h.sourceId = r[6];
      if (r[7] !== '' && r[7] !== undefined) h.operator = r[7];
      if (r[8] !== '' && r[8] !== undefined) h.target = Number(r[8]);
      return h;
    });
}

function readSettings() {
  const sh = getSheet('Meta');
  const values = sh.getDataRange().getValues();
  const settings = { overallThreshold: 70 };
  values.slice(1).forEach(function (r) {
    if (r[0] === 'overallThreshold') settings.overallThreshold = Number(r[1]) || 70;
  });
  return settings;
}

function readLogs(habits) {
  const sh = getSheet('Log');
  const values = sh.getDataRange().getValues();
  const logs = {};
  if (values.length < 2) return logs;
  values.slice(1).forEach(function (r) {
    if (!r[0]) return;
    const dateKey = formatDateKey(r[0]);
    const entry = {};
    habits.forEach(function (h, i) {
      const v = r[i + 1];
      entry[h.id] = (v === '' || v === undefined) ? '' : v;
    });
    entry.notes = r[habits.length + 1] || '';
    logs[dateKey] = entry;
  });
  return logs;
}

function formatDateKey(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, '0');
    const d = String(v.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  return String(v);
}

/* ---------- save ---------- */

function saveState(payload) {
  const habits = payload.habits || [];
  writeHabits(habits);
  writeSettings(payload.settings || {});
  writeLogs(habits, payload.logs || {});
}

function writeHabits(habits) {
  const sh = getSheet('Config');
  sh.clearContents();
  const rows = [['id', 'name', 'type', 'unit', 'goal', 'points', 'sourceId', 'operator', 'target']];
  habits.forEach(function (h) {
    rows.push([
      h.id, h.name, h.type, h.unit || '',
      h.goal !== undefined ? h.goal : '',
      h.points !== undefined ? h.points : '',
      h.sourceId || '', h.operator || '',
      h.target !== undefined ? h.target : ''
    ]);
  });
  sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
}

function writeSettings(settings) {
  const sh = getSheet('Meta');
  sh.clearContents();
  const rows = [['key', 'value'], ['overallThreshold', settings.overallThreshold !== undefined ? settings.overallThreshold : 70]];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
}

function writeLogs(habits, logs) {
  const sh = getSheet('Log');
  sh.clearContents();
  const headers = ['Date'].concat(habits.map(function (h) { return h.name; })).concat(['Notes']);
  const rows = [headers];
  Object.keys(logs).sort().forEach(function (dateKey) {
    const entry = logs[dateKey];
    const row = [dateKey];
    habits.forEach(function (h) { row.push(entry[h.id] !== undefined ? entry[h.id] : ''); });
    row.push(entry.notes || '');
    rows.push(row);
  });
  sh.getRange(1, 1, rows.length, headers.length).setValues(rows);
}
