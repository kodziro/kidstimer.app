/*
  TelemetryDeck "printable-download" signal for kidstimer.app (the web site
  only; the iOS app has no analytics).

  Loaded only by guides/transition-timer-for-kids.html and
  guides/potty-training-timer.html. It does not touch
  appstore-click.js, which keeps sending its own signals on every page.

  One signal per click on a download link of a printable PDF. Such a link
  carries data-printable with one of the fixed names below. Payload
  { page, file, source, path, referrer }, the same fields and the same rules
  as "appstore-click": no query strings, no full URLs, nothing personal.

  - The links have the download attribute, so the page stays open and the
    request is not cut off. If the SDK fails to load, nothing is sent and the
    links keep working as plain links.
  - Cookieless: clientUser is a random value per page load, never stored (its
    own value, not the one of appstore-click.js: count signals, not users,
    when you compare the two).
  - Test mode on localhost / 127.0.0.1 / file:, as in appstore-click.js.
  - Same idea and name as on visual-schedule.app; the app id below is the one
    of kidstimer.app (the same as in appstore-click.js).
*/
(function () {
  var APP_ID = 'C8069B87-B2F9-4171-A86E-90D5F369254D';
  var SDK_URL = 'https://cdn.jsdelivr.net/npm/@telemetrydeck/sdk@2.0.4/dist/telemetrydeck.js';
  var FILES = { 'transition-cards': 1, 'potty-plan': 1 };
  var td = null;

  function pageSlug() {
    var guide = location.pathname.match(/\/guides\/([^\/]+)\.html$/);
    return guide ? 'guide-' + guide[1] : 'other';
  }

  function referrerHost() {
    try {
      return document.referrer ? new URL(document.referrer).hostname : '';
    } catch (e) { return ''; }
  }

  function source() {
    var utm = '';
    try { utm = new URLSearchParams(location.search).get('utm_source') || ''; } catch (e) {}
    if (utm) return utm.toLowerCase().slice(0, 100);
    var host = referrerHost();
    if (host && host !== location.hostname) return host;
    return 'none';
  }

  function randomId() {
    try {
      if (crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (e) {}
    return String(Date.now()) + '-' + Math.random().toString(36).slice(2);
  }

  function isTestMode() {
    return /^localhost$|^127(\.\d+){0,2}\.\d+$|^\[::1?]$/.test(location.hostname) ||
      location.protocol === 'file:';
  }

  try {
    import(SDK_URL).then(function (mod) {
      var TelemetryDeck = mod.default;
      td = new TelemetryDeck({
        appID: APP_ID,
        clientUser: randomId(),
        testMode: isTestMode()
      });
    }).catch(function () { /* SDK unavailable: links still work, no signal */ });
  } catch (e) { /* dynamic import unsupported: same fallback */ }

  document.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!target || !target.closest || !td) return;
    var link = target.closest('a[data-printable]');
    if (!link) return;
    var file = link.getAttribute('data-printable');
    if (!FILES[file]) return;
    try {
      td.signal('printable-download', {
        page: pageSlug(),
        file: file,
        source: source(),
        path: location.pathname,
        referrer: referrerHost() || 'none'
      }).catch(function () {});
    } catch (e) {}
  });
})();
