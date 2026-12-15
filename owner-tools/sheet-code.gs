/**
 * Access-code checker for Gridiron Lab, Hardwood Lab and Pitch Lab.
 *
 * Paste this whole file into your codes Sheet under Extensions > Apps Script (replacing what's there),
 * save, then follow the setup guide. Players never see this Sheet: the games only ask
 * "is this code OK for this computer?" and get back yes or no.
 *
 * Columns on the "Codes" tab:
 *   Code          the 12-character code you give a buyer (ABCD-EFGH-JKLM)
 *   Buyer         who you gave it to
 *   Device limit  how many computers the code works on (blank = 2)
 *   Status        "active" or "off". Set to "off" to cancel a code.
 *   Devices used  filled in by the game. Clear this cell to let a buyer start over on new computers.
 *   First used / Last checked / Checks / Notes   for your records
 *
 * BACKUP CHECK for computers that block Google scripts:
 *   Run "Set up backup check" once (menu, or pick setupBackup in the editor and press Run).
 *   It makes a second, separate Sheet called "Game codes - public check list" that anyone with the link can VIEW.
 *   That Sheet holds only scrambled fingerprints of your codes (never the codes, never names), so it's safe to be public.
 *   It updates by itself when you make, turn off or edit codes.
 *
 * DEVICE COUNTING on computers that block Google scripts:
 *   Run "Set up device counting" once (menu, or pick setupCounting in the editor and press Run).
 *   It makes a small Google Form called "Game codes - unlock requests". On a blocked computer the game quietly fills it in
 *   with the code and its device ID, this script checks it exactly like a normal unlock (fills in Devices used, dates, Checks),
 *   and the public list tells the game "this computer is allowed" or "this code is full". Leave the form alone.
 */

var TAB = 'Codes';
var HEAD = ['Code', 'Buyer', 'Device limit', 'Status', 'Devices used', 'First used', 'Last checked', 'Checks', 'Notes'];
var DEFAULT_LIMIT = 2;
var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1, so codes are easy to read

// ---------- menu in the Sheet ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Game codes')
    .addItem('Make a new code', 'makeCode')
    .addItem('Turn off the selected code', 'turnOff')
    .addItem('Turn on the selected code', 'turnOn')
    .addItem('Reset devices for the selected code', 'resetDevices')
    .addSeparator()
    .addItem('Set up this sheet', 'setup')
    .addItem('Set up backup check', 'setupBackup')
    .addItem('Set up device counting', 'setupCounting')
    .addToUi();
}

function setup() {
  var sh = tab_();
  sh.setColumnWidth(1, 150); sh.setColumnWidth(2, 160); sh.setColumnWidth(5, 220);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(['active', 'off'], true).setAllowInvalid(false).build();
  sh.getRange(2, 4, 999, 1).setDataValidation(rule);
  var msg = 'The Codes tab is ready.';
  if (sh.getLastRow() < 2) {
    var code = addCode_(sh, 'You (owner)', 3);
    msg += '\n\nYour own code (works on 3 computers):\n\n' + code;
  }
  SpreadsheetApp.getUi().alert(msg);
}

function makeCode() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Make a new code', 'Who is this code for? (their name)', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var name = String(r.getResponseText() || '').trim() || 'Buyer';
  var code = addCode_(tab_(), name, DEFAULT_LIMIT);
  ui.alert('Code for ' + name + ':\n\n' + code + '\n\nSend this to them with the game. It works on ' + DEFAULT_LIMIT +
    ' computers. You can change that in the "Device limit" column.');
}

function turnOff() { setSelected_(4, 'off', 'Turned off. That code stops working the next time the game checks in.'); }
function turnOn() { setSelected_(4, 'active', 'Turned back on.'); }
function resetDevices() { setSelected_(5, '', 'Devices cleared. The buyer can unlock again on new computers.'); }

// ---------- the check the games call ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  var res;
  try { res = check_(p.code, p.dev); } catch (err) { res = { ok: false, why: 'error' }; }
  var out = JSON.stringify(res);
  var cb = String(p.cb || '');
  if (/^[A-Za-z_$][\w$]{0,40}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + out + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

function check_(codeIn, devIn) {
  var code = clean_(codeIn), dev = clean_(devIn);
  if (code.length !== 12 || dev.length !== 8) return { ok: false, why: 'bad' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // two computers unlocking at the same moment take turns
  try {
    var sh = tab_();
    var last = sh.getLastRow();
    if (last < 2) return { ok: false, why: 'bad' };
    var rows = sh.getRange(2, 1, last - 1, HEAD.length).getValues(), added = false;
    for (var i = 0; i < rows.length; i++) {
      if (clean_(rows[i][0]) !== code) continue;
      var r = rows[i], row = i + 2;
      var status = String(r[3] || '').trim().toLowerCase();
      if (status && status !== 'active' && status !== 'on') return { ok: false, why: 'off' };
      var limit = parseInt(r[2], 10);
      if (!(limit > 0)) limit = DEFAULT_LIMIT;
      var devs = String(r[4] || '').split(/[\s,;]+/).map(clean_).filter(function (d) { return d.length === 8; });
      var now = new Date();
      if (devs.indexOf(dev) < 0) {
        if (devs.length >= limit) return { ok: false, why: 'full', lim: limit };
        devs.push(dev);
        sh.getRange(row, 5).setValue(devs.map(function (d) { return d.slice(0, 4) + '-' + d.slice(4); }).join(', '));
        if (!r[5]) sh.getRange(row, 6).setValue(now);
        added = true;
      }
      sh.getRange(row, 7, 1, 2).setValues([[now, (parseInt(r[7], 10) || 0) + 1]]);
      if (added) { try { SpreadsheetApp.flush(); syncPublic(); } catch (e) {} }
      return { ok: true, name: String(r[1] || '').trim().split(/\s+/)[0], lim: limit, used: devs.length };
    }
    return { ok: false, why: 'bad' };
  } finally {
    lock.releaseLock();
  }
}

// ---------- helpers ----------
function book_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  var props = PropertiesService.getScriptProperties();
  if (ss) { if (props.getProperty('CODES_SHEET_ID') !== ss.getId()) props.setProperty('CODES_SHEET_ID', ss.getId()); return ss; }
  return SpreadsheetApp.openById(props.getProperty('CODES_SHEET_ID'));
}

function tab_() {
  var ss = book_();
  var sh = ss.getSheetByName(TAB) || ss.insertSheet(TAB);
  if (String(sh.getRange(1, 1).getValue()) !== 'Code') {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function clean_(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

function newCode_(sh) {
  var used = {};
  if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (v) { used[clean_(v[0])] = 1; });
  for (var tries = 0; tries < 50; tries++) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Date.now());
    var k = '';
    for (var i = 0; i < 12; i++) k += ALPHA[(bytes[i] + 256) % 32];
    if (!used[k]) return k.slice(0, 4) + '-' + k.slice(4, 8) + '-' + k.slice(8, 12);
  }
  throw new Error('Could not make a unique code');
}

function addCode_(sh, name, limit) {
  sh.getRange('A:A').setNumberFormat('@'); // keep codes as plain text
  var code = newCode_(sh);
  sh.appendRow([code, name, limit, 'active', '', '', '', 0, '']);
  try { syncPublic(); } catch (e) {}
  return code;
}

function setSelected_(col, value, done) {
  var ui = SpreadsheetApp.getUi();
  var sh = SpreadsheetApp.getActiveSheet();
  var row = sh.getActiveRange() ? sh.getActiveRange().getRow() : 0;
  if (sh.getName() !== TAB || row < 2 || !sh.getRange(row, 1).getValue()) {
    ui.alert('First click any cell in the row of the code you want to change (on the Codes tab).');
    return;
  }
  sh.getRange(row, col).setValue(value);
  try { syncPublic(); } catch (e) {}
  ui.alert(sh.getRange(row, 1).getValue() + ' (' + sh.getRange(row, 2).getValue() + '): ' + done);
}

// ---------- backup check (public list of fingerprints) ----------
var PUB_KEY = 'PUBLIC_SHEET_ID';

// a one-way scramble of a code. The game can check a typed code against it, but nobody can turn it back into the code.
function fingerprint_(code) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'GLAB1:' + clean_(code), Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join('');
}

function pubSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(PUB_KEY);
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var ss = SpreadsheetApp.create('Game codes - public check list');
  DriveApp.getFileById(ss.getId()).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  props.setProperty(PUB_KEY, ss.getId());
  return ss;
}

// copy every code's fingerprint and on/off status to the public list
// a one-way scramble of code + computer, so the list can say "this computer is allowed" without showing either
function devFingerprint_(code, dev) { return fingerprint_('D' + clean_(code) + 'X' + clean_(dev)).slice(0, 32); }

function syncPublic() {
  var sh = tab_(), last = sh.getLastRow(), out = [['Fingerprint', 'Status', 'Devices', 'Full']];
  if (last >= 2) sh.getRange(2, 1, last - 1, 5).getValues().forEach(function (r) {
    if (clean_(r[0]).length !== 12) return;
    var st = String(r[3] || '').trim().toLowerCase();
    var limit = parseInt(r[2], 10); if (!(limit > 0)) limit = DEFAULT_LIMIT;
    var devs = String(r[4] || '').split(/[\s,;]+/).map(clean_).filter(function (d) { return d.length === 8; });
    out.push([fingerprint_(r[0]), (!st || st === 'active' || st === 'on') ? 'active' : 'off',
      'L ' + devs.map(function (d) { return devFingerprint_(r[0], d); }).join(' '), devs.length >= limit ? 'yes' : 'no']);
  });
  var pub = pubSheet_().getSheets()[0];
  pub.clearContents();
  pub.getRange(1, 1, out.length, 4).setNumberFormat('@').setValues(out);
  return pubSheet_().getId();
}

function setupBackup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'syncPublic'; });
  if (!has) ScriptApp.newTrigger('syncPublic').forSpreadsheet(ss).onEdit().create(); // re-sync when you edit the Codes tab by hand
  var id = syncPublic();
  var msg = 'Backup check is ready.\n\nPublic list ID (send this to Claude, or paste it into SL_PUB in sheetlock.js):\n\n' + id;
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
}

// ---------- phone helpers (run these from the editor: pick the name next to Debug, then press Run) ----------
function phoneSetup() {
  var sh = tab_();
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(['active', 'off'], true).setAllowInvalid(false).build();
  sh.getRange(2, 4, 999, 1).setDataValidation(rule);
  if (sh.getLastRow() < 2) Logger.log('YOUR OWNER CODE: ' + addCode_(sh, 'You (owner)', 3));
  else Logger.log('Already set up. Your codes are on the Codes tab.');
}

function phoneNewCode() {
  var NAME = 'Buyer name here';   // <- change this to the buyer's name each time
  Logger.log('Code for ' + NAME + ': ' + addCode_(tab_(), NAME, DEFAULT_LIMIT));
}

// ---------- device counting for blocked computers (a Google Form the game fills in) ----------
function setupCounting() {
  book_(); // remembers which Sheet holds your codes
  var props = PropertiesService.getScriptProperties(), form = null, id = props.getProperty('FORM_ID');
  if (id) { try { form = FormApp.openById(id); } catch (e) { form = null; } }
  if (!form) {
    form = FormApp.create('Game codes - unlock requests');
    form.setDescription('Used by your games to count computers. Leave this form alone.');
    form.addTextItem().setTitle('Code');
    form.addTextItem().setTitle('Device');
    props.setProperty('FORM_ID', form.getId());
  }
  try { form.setCollectEmail(false); } catch (e) {}
  try { form.setRequireLogin(false); } catch (e) {}       // only exists on school/work accounts
  try { form.setPublished(true); } catch (e) {}           // newer Google accounts start forms unpublished
  try { form.setAcceptingResponses(true); } catch (e) {}
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onUnlockForm'; });
  if (!has) ScriptApp.newTrigger('onUnlockForm').forForm(form).onFormSubmit().create();
  // the backup list has to exist too
  var hasSync = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'syncPublic'; });
  if (!hasSync) ScriptApp.newTrigger('syncPublic').forSpreadsheet(book_()).onEdit().create();
  syncPublic();
  // work out the form's public address and the two answer boxes
  var items = form.getItems(), pre = form.createResponse()
    .withItemResponse(items[0].asTextItem().createResponse('QQCODEQQ'))
    .withItemResponse(items[1].asTextItem().createResponse('QQDEVQQ')).toPrefilledUrl();
  var pub = (pre.match(/\/forms\/d\/e\/([^\/]+)\//) || [])[1];
  var e1 = (pre.match(/entry\.(\d+)=QQCODEQQ/) || [])[1], e2 = (pre.match(/entry\.(\d+)=QQDEVQQ/) || [])[1];
  var msg = 'Device counting is ready.\n\nSend this line to Claude:\n\n' + pub + ':' + e1 + ':' + e2;
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
}

// runs by itself each time a game fills in the form
function onUnlockForm(e) {
  var code = '', dev = '';
  try {
    e.response.getItemResponses().forEach(function (ir) {
      var t = ir.getItem().getTitle(), v = String(ir.getResponse() || '');
      if (t === 'Code') code = v; else if (t === 'Device') dev = v;
    });
  } catch (err) { return; }
  try { check_(code, dev); } catch (err) {}
  try { syncPublic(); } catch (err) {}
  try { FormApp.openById(PropertiesService.getScriptProperties().getProperty('FORM_ID')).deleteResponse(e.response.getId()); } catch (err) {} // keep codes out of the form
}
