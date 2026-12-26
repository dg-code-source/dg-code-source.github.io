/**
 * Contemplative Digital Library — Whole-site PWA bootstrap
 *
 * Registers the root service worker, reports offline-cache progress, and
 * shows an Install App button once the offline snapshot is ready and the
 * browser offers installation.
 */
(function () {
  'use strict';

  var statusEl = document.getElementById('offline-status');
  var statusText = document.getElementById('offline-status-text');
  var installBtn = document.getElementById('install-app-btn');
  var deferredPrompt = null;
  var offlineReady = false;
  var installed = false;
  var recacheRequested = false;

  function setStatus(state, text) {
    if (!statusEl || !statusText) return;
    statusEl.hidden = false;
    statusEl.setAttribute('data-state', state);
    statusText.textContent = text;
  }

  function updateInstallButton() {
    if (!installBtn) return;
    installBtn.hidden = !(deferredPrompt && offlineReady && !installed);
  }

  function markReady() {
    recacheRequested = false;
    if (offlineReady) return;
    offlineReady = true;
    setStatus('ready', installed ? 'Installed — works offline' : 'Offline ready — works without internet');
    updateInstallButton();
  }

  function markSaving(text) {
    if (offlineReady) return;
    setStatus('saving', text || 'Preparing offline library… stay online');
    updateInstallButton();
  }

  function markError() {
    offlineReady = false;
    recacheRequested = false;
    setStatus('error', 'Offline download incomplete — check your connection and reload');
    updateInstallButton();
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    updateInstallButton();
  });

  window.addEventListener('appinstalled', function () {
    installed = true;
    deferredPrompt = null;
    offlineReady = true;
    setStatus('ready', 'Installed — works offline');
    updateInstallButton();
  });

  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      updateInstallButton();
      var promptPromise = promptEvent.prompt();
      if (promptPromise && typeof promptPromise.catch === 'function') {
        promptPromise.catch(function () {});
      }
      if (promptEvent.userChoice && typeof promptEvent.userChoice.then === 'function') {
        promptEvent.userChoice.catch(function () {});
      }
    });
  }

  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    return;
  }

  var registrationRef = null;
  var watchedWorkers = typeof WeakSet === 'function' ? new WeakSet() : null;

  function queryStatus() {
    return navigator.serviceWorker.ready.then(function (registration) {
      registrationRef = registration;
      if (!registration.active) return;
      return new Promise(function (resolve) {
        var channel = new MessageChannel();
        var settled = false;
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          resolve();
        }, 4000);

        channel.port1.onmessage = function (event) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          var data = event.data || {};
          if (data.type === 'OFFLINE_STATUS') {
            if (data.ready) {
              markReady();
            } else if (!offlineReady) {
              markSaving('Preparing offline library… stay online');
              if (!recacheRequested) {
                recacheRequested = true;
                try {
                  registration.active.postMessage({ type: 'CACHE_LIBRARY' });
                } catch (error) {
                  recacheRequested = false;
                }
              }
            }
          }
          resolve();
        };

        try {
          registration.active.postMessage({ type: 'GET_OFFLINE_STATUS' }, [channel.port2]);
        } catch (error) {
          clearTimeout(timer);
          settled = true;
          resolve();
        }
      });
    }).catch(function () {});
  }

  function watchWorker(worker) {
    if (!worker) return;
    if (watchedWorkers) {
      if (watchedWorkers.has(worker)) return;
      watchedWorkers.add(worker);
    }

    if (worker.state === 'activated' || worker.state === 'installed') {
      queryStatus();
    }

    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed') {
        if (!offlineReady) setStatus('saving', 'Finishing offline setup…');
      } else if (worker.state === 'activated') {
        queryStatus();
      } else if (worker.state === 'redundant') {
        if (registrationRef && registrationRef.active) {
          queryStatus();
        } else {
          markError();
        }
      }
    });
  }

  function setupRegistration(registration) {
    registrationRef = registration;
    if (registration.installing) watchWorker(registration.installing);
    if (registration.waiting) watchWorker(registration.waiting);
    registration.addEventListener('updatefound', function () {
      watchWorker(registration.installing);
    });
  }

  navigator.serviceWorker.addEventListener('message', function (event) {
    var data = event.data || {};
    if (data.type === 'OFFLINE_PROGRESS') {
      markSaving('Preparing offline library… ' + data.cached + ' / ' + data.total + ' files');
    } else if (data.type === 'OFFLINE_READY') {
      markReady();
    } else if (data.type === 'OFFLINE_FAILED') {
      if (!offlineReady) markError();
    }
  });

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    queryStatus();
  });

  window.addEventListener('load', function () {
    if (navigator.serviceWorker.controller) {
      queryStatus();
    } else {
      markSaving('Preparing offline library… stay online');
    }

    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then(function (registration) {
        setupRegistration(registration);
        queryStatus();
      })
      .catch(function (error) {
        console.warn('[PWA] Service worker registration failed:', error);
        markError();
      });
  });

  // If the app is opened from the home screen, reflect that once status loads.
  if ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true) {
    installed = true;
  }
})();
