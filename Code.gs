/**
 * TaxSync — Google Apps Script backend
 *
 * Use a script BOUND to this spreadsheet: open the Sheet → Extensions → Apps Script → paste here.
 * The grid stays empty until you run setup once: TaxSync menu → "Crear pestañas…", or run setupTaxSyncSheets in the editor.
 *
 * Deploy as Web app: Execute as Me, Anyone (anonymous) can access
 * Script properties (Project Settings → Script properties):
 *   API_SECRET — same as Vercel APPS_SCRIPT_SECRET
 *   PIN_SALT — random string; strengthens PIN hashing (optional; default used if empty)
 */

var SHEET_RESTAURANTS = 'Restaurants';
var SHEET_RATES = 'Rates';
var SHEET_SALES = 'Sales';
var SHEET_WEEKLY = 'WeeklyAlerts';
var SHEET_REPORTS = 'Reports';
var SHEET_OAUTH = 'OAuthTokens';

var HEADERS = {};
HEADERS[SHEET_RESTAURANTS] = [
  'id',
  'nombre',
  'direccion',
  'ciudad',
  'zip',
  'estado',
  'telefono',
  'email',
  'pin_hash',
  'pos',
  'plataformas_activas',
  'prepayment_required',
  'fecha_registro',
  'status',
];
HEADERS[SHEET_RATES] = [
  'restaurant_id',
  'mes',
  'año',
  'quarter',
  'mes_del_quarter',
  'rate_oficial',
  'rate_desglose',
  'rate_pos',
  'rate_doordash',
  'rate_ubereats',
  'rate_grubhub',
  'rate_slice',
  'discrepancia_flag',
  'impacto_dolares',
];
HEADERS[SHEET_SALES] = [
  'restaurant_id',
  'mes',
  'año',
  'quarter',
  'plataforma',
  'ventas_brutas',
  'tax_colectado',
  'tax_remitido_plataforma',
  'es_non_taxable',
  'tax_neto_restaurante',
];
HEADERS[SHEET_WEEKLY] = [
  'restaurant_id',
  'semana_inicio',
  'semana_fin',
  'ventas_semana',
  'tax_a_transferir',
  'email_enviado',
  'fecha_envio',
];
HEADERS[SHEET_REPORTS] = [
  'restaurant_id',
  'tipo',
  'mes',
  'año',
  'quarter',
  'gross_sales',
  'non_taxable',
  'taxable_sales',
  'tax_due',
  'prepayments_anteriores',
  'balance_final',
  'status',
  'url_pdf',
  'fecha_aprobacion',
];
HEADERS[SHEET_OAUTH] = [
  'restaurant_id',
  'platform_id',
  'access_token',
  'refresh_token',
  'expires_at',
  'merchant_id',
  'updated_at',
];

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'taxsync-apps-script', ts: new Date().toISOString() })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var out = { ok: false };
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var secret = PropertiesService.getScriptProperties().getProperty('API_SECRET');
    if (!secret || body.secret !== secret) {
      out.error = 'unauthorized';
      return jsonResponse(out, 401);
    }
    var action = body.action;
    var payload = body.payload || {};
    out = routeAction(action, payload);
    return jsonResponse(out, out.ok === false && out.error ? 400 : 200);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 500);
  }
}

function jsonResponse(obj, status) {
  var output = ContentService.createTextOutput(JSON.stringify(obj));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

function routeAction(action, payload) {
  ensureWorkbook_();
  switch (action) {
    case 'ping':
      return { ok: true, pong: true };
    case 'createRestaurant':
      return createRestaurant_(payload);
    case 'getRestaurant':
      return getRestaurant_(payload);
    case 'getRestaurantPublic':
      return getRestaurantPublic_(payload);
    case 'verifyPin':
      return verifyPin_(payload);
    case 'updateRestaurant':
      return updateRestaurant_(payload);
    case 'listRestaurants':
      return listRestaurants_(payload);
    case 'upsertRate':
      return upsertRate_(payload);
    case 'getRatesForRestaurant':
      return getRatesForRestaurant_(payload);
    case 'upsertSalesRow':
      return upsertSalesRow_(payload);
    case 'getSalesForRestaurant':
      return getSalesForRestaurant_(payload);
    case 'appendWeeklyAlert':
      return appendWeeklyAlert_(payload);
    case 'listWeeklyAlerts':
      return listWeeklyAlerts_(payload);
    case 'appendReport':
      return appendReport_(payload);
    case 'listReports':
      return listReports_(payload);
    case 'updateReportStatus':
      return updateReportStatus_(payload);
    case 'cronWeeklyAlerts':
      return cronWeeklyAlerts_(payload);
    case 'upsertOAuthToken':
      return upsertOAuthToken_(payload);
    default:
      return { ok: false, error: 'unknown_action' };
  }
}

/** Adds a menu on the spreadsheet so you can create tabs + row-1 headers without the editor. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('TaxSync')
    .addItem('Crear pestañas y encabezados (Setup sheets)', 'setupTaxSyncSheets')
    .addToUi();
}

/** Creates the six tabs and HEADER row — run once from the editor or from the TaxSync menu in the Sheet. */
function setupTaxSyncSheets() {
  ensureWorkbook_();
}

function ensureWorkbook_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Open this script from the bound spreadsheet (Extensions → Apps Script).');
  }
  [SHEET_RESTAURANTS, SHEET_RATES, SHEET_SALES, SHEET_WEEKLY, SHEET_REPORTS, SHEET_OAUTH].forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
    }
    var want = HEADERS[name];
    var first = sh.getRange(1, 1, 1, Math.max(want.length, sh.getLastColumn())).getValues()[0];
    var empty = first.join('') === '';
    if (empty || (first[0] !== want[0] && sh.getLastRow() === 0)) {
      sh.clear();
      sh.getRange(1, 1, 1, want.length).setValues([want]);
    } else if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, want.length).setValues([want]);
    }
  });
}

function getSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) ensureWorkbook_();
  sh = ss.getSheetByName(name);
  if (!sh) throw new Error('Missing sheet ' + name);
  return sh;
}

function rowToObj_(headers, row) {
  var o = {};
  for (var i = 0; i < headers.length; i++) {
    o[headers[i]] = row[i];
  }
  return o;
}

function findHeaderRow_(sh) {
  var lastCol = sh.getLastColumn();
  if (lastCol < 1) return [];
  return sh.getRange(1, 1, 1, lastCol).getValues()[0];
}

function hashPin_(restaurantId, pinPlain) {
  var salt = PropertiesService.getScriptProperties().getProperty('PIN_SALT') || 'change-me-pin-salt';
  var raw = String(pinPlain) + '|' + String(restaurantId) + '|' + salt;
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(function (b) {
    var v = (b + 256) % 256;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');
}

function generateId_() {
  return 'r_' + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

function createRestaurant_(p) {
  if (!p || !p.nombre || !p.pin) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var id = p.id || generateId_();
  var pinHash = hashPin_(id, p.pin);
  var row = headers.map(function (h) {
    if (h === 'id') return id;
    if (h === 'nombre') return p.nombre || '';
    if (h === 'direccion') return p.direccion || '';
    if (h === 'ciudad') return p.ciudad || '';
    if (h === 'zip') return p.zip || '';
    if (h === 'estado') return p.estado || 'CA';
    if (h === 'telefono') return p.telefono || '';
    if (h === 'email') return p.email || '';
    if (h === 'pin_hash') return pinHash;
    if (h === 'pos') return p.pos || '';
    if (h === 'plataformas_activas') return typeof p.plataformas_activas === 'string' ? p.plataformas_activas : JSON.stringify(p.plataformas_activas || {});
    if (h === 'prepayment_required') return p.prepayment_required === true || p.prepayment_required === 'true' ? 'TRUE' : 'FALSE';
    if (h === 'fecha_registro') return p.fecha_registro || new Date().toISOString();
    if (h === 'status') return p.status || 'active';
    return '';
  });
  sh.appendRow(row);
  return { ok: true, id: id };
}

function getRestaurantPublic_(p) {
  if (!p || !p.id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.id) === String(p.id)) {
      return { ok: true, id: o.id, nombre: o.nombre || '', status: o.status || 'active' };
    }
  }
  return { ok: false, error: 'not_found' };
}

function getRestaurant_(p) {
  if (!p || !p.id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    var o = rowToObj_(headers, row);
    if (String(o.id) === String(p.id)) {
      delete o.pin_hash;
      return { ok: true, restaurant: o };
    }
  }
  return { ok: false, error: 'not_found' };
}

function verifyPin_(p) {
  if (!p || !p.id || !p.pin) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.id) === String(p.id)) {
      var expected = o.pin_hash;
      var got = hashPin_(p.id, p.pin);
      if (expected !== got) return { ok: false, error: 'invalid_pin' };
      delete o.pin_hash;
      return { ok: true, restaurant: o };
    }
  }
  return { ok: false, error: 'not_found' };
}

function updateRestaurant_(p) {
  if (!p || !p.id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.id) === String(p.id)) {
      var rowIdx = r + 1;
      var updates = p.patch || {};
      headers.forEach(function (h, c) {
        if (h === 'id') return;
        if (h === 'pin_hash' && p.newPin) {
          sh.getRange(rowIdx, c + 1).setValue(hashPin_(p.id, p.newPin));
        } else if (updates.hasOwnProperty(h)) {
          var val = updates[h];
          if (h === 'prepayment_required') val = val === true || val === 'TRUE' ? 'TRUE' : 'FALSE';
          if (h === 'plataformas_activas' && typeof val === 'object') val = JSON.stringify(val);
          sh.getRange(rowIdx, c + 1).setValue(val);
        }
      });
      return { ok: true };
    }
  }
  return { ok: false, error: 'not_found' };
}

function listRestaurants_(p) {
  /** Caller must be trusted (Vercel /api/sheets validates ADMIN_PASSWORD before forwarding). */
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var list = [];
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    delete o.pin_hash;
    list.push(o);
  }
  return { ok: true, restaurants: list };
}

function upsertRate_(p) {
  if (!p || !p.restaurant_id) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_RATES);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var key = [p.restaurant_id, p.mes, p.año].join('|');
  var found = -1;
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if ([o.restaurant_id, o.mes, o.año].join('|') === key) {
      found = r + 1;
      break;
    }
  }
  var row = headers.map(function (h) {
    if (p.hasOwnProperty(h)) return typeof p[h] === 'object' ? JSON.stringify(p[h]) : p[h];
    return '';
  });
  if (found > 0) {
    sh.getRange(found, 1, found, row.length).setValues([row]);
  } else {
    sh.appendRow(row);
  }
  return { ok: true };
}

function getRatesForRestaurant_(p) {
  if (!p || !p.restaurant_id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_RATES);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var rows = [];
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.restaurant_id) === String(p.restaurant_id)) rows.push(o);
  }
  return { ok: true, rates: rows };
}

function upsertSalesRow_(p) {
  if (!p || !p.restaurant_id || !p.plataforma) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_SALES);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var key = [p.restaurant_id, p.mes, p.año, p.plataforma].join('|');
  var found = -1;
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if ([o.restaurant_id, o.mes, o.año, o.plataforma].join('|') === key) {
      found = r + 1;
      break;
    }
  }
  var row = headers.map(function (h) {
    if (p.hasOwnProperty(h)) {
      if (h === 'es_non_taxable') return p[h] === true || p[h] === 'TRUE' ? 'TRUE' : 'FALSE';
      return p[h];
    }
    return '';
  });
  if (found > 0) sh.getRange(found, 1, found, row.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true };
}

function getSalesForRestaurant_(p) {
  if (!p || !p.restaurant_id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_SALES);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var rows = [];
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.restaurant_id) !== String(p.restaurant_id)) continue;
    if (p.mes != null && String(o.mes) !== String(p.mes)) continue;
    if (p.año != null && String(o.año) !== String(p.año)) continue;
    rows.push(o);
  }
  return { ok: true, sales: rows };
}

function appendWeeklyAlert_(p) {
  if (!p || !p.restaurant_id) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_WEEKLY);
  var headers = findHeaderRow_(sh);
  var row = headers.map(function (h) {
    if (p.hasOwnProperty(h)) {
      if (h === 'email_enviado') return p[h] === true || p[h] === 'TRUE' ? 'TRUE' : 'FALSE';
      return p[h];
    }
    return '';
  });
  sh.appendRow(row);
  return { ok: true };
}

function listWeeklyAlerts_(p) {
  if (!p || !p.restaurant_id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_WEEKLY);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var rows = [];
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.restaurant_id) === String(p.restaurant_id)) rows.push(o);
  }
  return { ok: true, alerts: rows };
}

function appendReport_(p) {
  if (!p || !p.restaurant_id || !p.tipo) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_REPORTS);
  var headers = findHeaderRow_(sh);
  var row = headers.map(function (h) {
    return p.hasOwnProperty(h) ? p[h] : '';
  });
  sh.appendRow(row);
  return { ok: true };
}

function listReports_(p) {
  if (!p || !p.restaurant_id) return { ok: false, error: 'missing_id' };
  var sh = getSheet_(SHEET_REPORTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var rows = [];
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.restaurant_id) === String(p.restaurant_id)) rows.push(o);
  }
  return { ok: true, reports: rows };
}

function updateReportStatus_(p) {
  if (!p || !p.restaurant_id || p.rowIndex == null) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_REPORTS);
  var headers = findHeaderRow_(sh);
  var rowIdx = Number(p.rowIndex);
  if (rowIdx < 2) return { ok: false, error: 'bad_row' };
  if (p.status) {
    var c = headers.indexOf('status');
    if (c >= 0) sh.getRange(rowIdx, c + 1).setValue(p.status);
  }
  if (p.url_pdf) {
    var u = headers.indexOf('url_pdf');
    if (u >= 0) sh.getRange(rowIdx, u + 1).setValue(p.url_pdf);
  }
  if (p.fecha_aprobacion) {
    var f = headers.indexOf('fecha_aprobacion');
    if (f >= 0) sh.getRange(rowIdx, f + 1).setValue(p.fecha_aprobacion);
  }
  return { ok: true };
}

function cronWeeklyAlerts_(payload) {
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var data = sh.getDataRange().getValues();
  var active = [];
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.status || 'active') === 'active') active.push(o.id);
  }
  return {
    ok: true,
    activeCount: active.length,
    message:
      'Stub: wire Resend + sales aggregation in WeeklyAlert module. Restaurants counted: ' + active.length,
  };
}

function mergePlataformasOAuth_(restaurantId, platformId) {
  var sh = getSheet_(SHEET_RESTAURANTS);
  var headers = findHeaderRow_(sh);
  var ci = headers.indexOf('plataformas_activas');
  if (ci < 0) return;
  var data = sh.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if (String(o.id) !== String(restaurantId)) continue;
    var raw = o.plataformas_activas;
    var json = {};
    try {
      json = JSON.parse(String(raw || '{}'));
    } catch (err) {
      json = {};
    }
    if (!json.platforms) json.platforms = [];
    if (json.pos && String(json.pos.id) === String(platformId)) {
      json.pos.oauth_connected = true;
      json.pos.connection_status = 'connected';
      json.pos.oauth_connected_at = new Date().toISOString();
    }
    for (var i = 0; i < json.platforms.length; i++) {
      if (String(json.platforms[i].id) === String(platformId)) {
        json.platforms[i].connection_status = 'connected';
        json.platforms[i].oauth_connected = true;
        json.platforms[i].oauth_connected_at = new Date().toISOString();
      }
    }
    sh.getRange(r + 1, ci + 1).setValue(JSON.stringify(json));
    return;
  }
}

function upsertOAuthToken_(p) {
  if (!p || !p.restaurant_id || !p.platform_id) return { ok: false, error: 'missing_fields' };
  var sh = getSheet_(SHEET_OAUTH);
  var headers = findHeaderRow_(sh);
  var key = [p.restaurant_id, p.platform_id].join('|');
  var data = sh.getDataRange().getValues();
  var found = -1;
  for (var r = 1; r < data.length; r++) {
    var o = rowToObj_(headers, data[r]);
    if ([o.restaurant_id, o.platform_id].join('|') === key) {
      found = r + 1;
      break;
    }
  }
  var row = headers.map(function (h) {
    if (h === 'restaurant_id') return p.restaurant_id;
    if (h === 'platform_id') return p.platform_id;
    if (h === 'access_token') return p.access_token || '';
    if (h === 'refresh_token') return p.refresh_token || '';
    if (h === 'expires_at') return p.expires_at || '';
    if (h === 'merchant_id') return p.merchant_id || '';
    if (h === 'updated_at') return new Date().toISOString();
    return '';
  });
  if (found > 0) {
    sh.getRange(found, 1, found, row.length).setValues([row]);
  } else {
    sh.appendRow(row);
  }
  mergePlataformasOAuth_(p.restaurant_id, p.platform_id);
  return { ok: true };
}
