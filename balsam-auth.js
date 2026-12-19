/* بلسم — عميل أكواد الاشتراك (balsam-auth.js)
 * ------------------------------------------------------------------
 * بيكلم نفس سيرفر نوفيا (Cloudflare Worker) على مسار /api/balsam.
 * الأكواد بتتولد من لوحة نون (لوحة الأكواد) وبتتقفل على أول جهاز يفعّلها.
 * البوابات: nutrition (الأنظمة التغذوية) و followup (المتابعة/برنامج الأكل).
 * مفيش أي بيانات طبية بتتبعت — بس معرّف الجهاز، والكود وقت التفعيل.
 */
(function (global) {
  'use strict';

  var API = 'https://novia-codes.omniasoliman086.workers.dev';
  var APP = 'balsam';
  var DEVICE_KEY = 'balsam.device.id';
  var CODE_KEY = 'balsam.license.code';
  var GATES_KEY = 'balsam.gates';

  function uuid() {
    try { if (global.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    var s = '';
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);
  }
  function deviceLabel() {
    try {
      var ua = (global.navigator && navigator.userAgent) || '';
      var kind = /iPhone|iPad|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'جهاز';
      var browser = /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
      return (kind + ' ' + browser).trim().slice(0, 60);
    } catch (e) { return 'جهاز'; }
  }
  function readLS(k){ try { return global.localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function writeLS(k,v){ try { global.localStorage.setItem(k, v); } catch (e) {} }

  var deviceId = readLS(DEVICE_KEY);
  if (!deviceId || deviceId.length < 8) { deviceId = uuid(); writeLS(DEVICE_KEY, deviceId); }

  function post(path, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'bad_response' }; }); });
  }

  function saveGates(list) {
    if (!Array.isArray(list)) return;
    writeLS(GATES_KEY, JSON.stringify(list.map(String)));
  }
  function gates() {
    try { var v = JSON.parse(readLS(GATES_KEY) || 'null'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function hasGate(key) { return gates().indexOf(String(key)) > -1; }

  function check() {
    return post('/api/' + APP + '/check', { deviceId: deviceId, code: readLS(CODE_KEY) || undefined })
      .then(function (r) {
        if (r && r.ok) {
          if (r.licensed) { writeLS(CODE_KEY, (r.record && r.record.code) || ''); saveGates(r.gates || []); }
          else if (!r.record) { saveGates([]); }
        }
        return r;
      });
  }

  function activate(code) {
    return post('/api/' + APP + '/activate', { code: code, deviceId: deviceId, deviceLabel: deviceLabel() })
      .then(function (r) {
        if (r && r.ok) { writeLS(CODE_KEY, r.code); saveGates(r.gates || []); }
        return r;
      });
  }

  var ERROR_TEXT = {
    code_not_found: 'الكود غلط أو مش موجود — راجعي الكود مع فريق نوفا ويلنس',
    code_revoked: 'الكود ده ملغي',
    code_used: 'الكود ده مستخدم على موبايل تاني — الكود لصاحبه بس',
    code_expired: 'الكود انتهت صلاحيته',
    code_required: 'اكتبي الكود الأول',
    device_required: 'مش عارفة أقرا بيانات الجهاز',
    offline: 'مفيش اتصال بالإنترنت — جرّبي تاني'
  };
  function errorText(e) { return ERROR_TEXT[e] || 'حصلت مشكلة — جرّبي تاني'; }

  global.BalsamAuth = {
    API: API, app: APP, deviceId: deviceId,
    check: check, activate: activate,
    gates: gates, hasGate: hasGate, saveGates: saveGates,
    errorText: errorText
  };
})(window);
