(() => {
  const endpoint = window.HOUSEHOLD_SYNC_CONFIG?.endpoint || '/.netlify/functions/household-state';
  const LAST_KEY = 'maison-sync-last-v1';
  let bridge, etag = null, lastLocal = localStorage.getItem(LAST_KEY) || '', busy = false;
  let statusText = 'La synchronisation est manuelle. Appuyez sur le nuage pour partager les données.';

  async function getRemote() {
    const response = await fetch(endpoint, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Lecture impossible (${response.status})`);
    return response.json();
  }
  async function putRemote(state) {
    const response = await fetch(endpoint, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, etag })
    });
    if (response.status === 409) throw new Error('CONFLICT');
    if (!response.ok) throw new Error(`Enregistrement impossible (${response.status})`);
    const result = await response.json(); etag = result.etag;
  }
  function remember() {
    lastLocal = JSON.stringify(bridge.getState());
    localStorage.setItem(LAST_KEY, lastLocal);
  }
  function localBackup() {
    const raw = bridge.exportLocal();
    if (raw) localStorage.setItem(`maison-backup-${new Date().toISOString()}`, raw);
  }
  async function synchronize() {
    if (busy) return;
    if (location.protocol === 'file:') {
      statusText = 'Ouvrez le lien Netlify en ligne pour synchroniser les appareils.';
      refreshLabel();
      return;
    }
    busy = true;
    statusText = 'Synchronisation en cours…';
    refreshLabel();
    try {
      const remote = await getRemote();
      etag = remote.etag || null;
      const hasLocal = !!bridge.exportLocal();
      const current = JSON.stringify(bridge.getState());
      const remoteSnapshot = remote.state ? JSON.stringify(remote.state) : null;

      if (remote.state && current === remoteSnapshot) {
        remember();
        statusText = 'Données déjà à jour sur cet appareil.';
      } else if (remote.state && (!hasLocal || current === lastLocal)) {
        if (hasLocal) localBackup();
        bridge.replaceState(remote.state);
        remember();
        statusText = 'Données partagées chargées.';
      } else if (remote.state) {
        const loadShared = confirm('Les données locales et partagées diffèrent. OK : charger celles du site. Annuler : envoyer celles de cet appareil.');
        if (loadShared) {
          localBackup();
          bridge.replaceState(remote.state);
          remember();
          statusText = 'Données partagées chargées.';
        } else {
          await putRemote(bridge.getState());
          remember();
          statusText = 'Données de cet appareil enregistrées et partagées.';
        }
      } else if (hasLocal) {
        if (confirm('Le stockage partagé est vide. Envoyer les données de cet appareil pour les retrouver sur vos autres appareils ?')) {
          await putRemote(bridge.getState());
          remember();
          statusText = 'Données enregistrées et partagées.';
        } else {
          statusText = 'Aucune donnée n’a été envoyée.';
        }
      } else {
        statusText = 'Le stockage partagé est vide. Importez d’abord votre sauvegarde, puis synchronisez.';
      }
    } catch (error) {
      statusText = error.message === 'CONFLICT'
        ? 'Les données ont changé sur un autre appareil. Relancez la synchronisation pour choisir quelle version garder.'
        : 'Connexion au stockage impossible. Vérifiez le réseau puis réessayez.';
      console.error('Synchronisation indisponible', error);
    } finally {
      busy = false;
      refreshLabel();
    }
  }
  function refreshLabel() {
    const label = document.getElementById('sync-state');
    if (label) label.textContent = statusText;
  }
  function show() {
    let root = document.getElementById('sync-overlay');
    if (!root) { root = document.createElement('div'); root.id = 'sync-overlay'; root.className = 'modal-backdrop'; document.body.append(root); }
    root.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="sync-title"><div class="modal-head"><h2 id="sync-title">Données partagées</h2><button class="modal-close" data-sync="close" aria-label="Fermer">×</button></div><p id="sync-state">${statusText}</p><p class="sync-note">La connexion au stockage se fait uniquement lorsque vous appuyez sur « Synchroniser maintenant ». Le même lien affichera alors les mêmes données sur vos appareils. Toute personne connaissant le lien peut les lire ou les modifier.</p><div class="modal-footer"><button class="btn btn-primary" data-sync="now">Synchroniser maintenant</button><button class="btn" data-sync="export">Sauvegarder sur cet appareil</button><label class="btn">Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-sync="import" hidden></label></div></section>`;
    root.onclick = e => { if (e.target === root || e.target.closest('[data-sync="close"]')) root.remove(); };
    root.querySelector('[data-sync="now"]').onclick = synchronize;
    root.querySelector('[data-sync="export"]').onclick = exportBackup;
    root.querySelector('[data-sync="import"]').onchange = importBackup;
  }
  function exportBackup() {
    const raw = bridge.exportLocal();
    if (!raw) { statusText = 'Aucune sauvegarde locale à exporter.'; refreshLabel(); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    a.download = 'gestion-de-la-maison-sauvegarde.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }
  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.products) || !Array.isArray(data.recipes)) throw new Error('Fichier invalide');
      if (!confirm('Remplacer les données de cet appareil par la sauvegarde ?')) return;
      localBackup();
      bridge.replaceState(data);
      statusText = 'Sauvegarde restaurée sur cet appareil. Appuyez sur Synchroniser maintenant pour la partager.';
      refreshLabel();
    } catch (error) { alert(`Restauration impossible : ${error.message}`); }
  }
  function initialize(appBridge) {
    bridge = appBridge;
    document.getElementById('sync-open')?.addEventListener('click', show);
  }
  window.HouseholdSync = {
    initialize,
    schedule() {
      statusText = 'Modifications enregistrées sur cet appareil. Appuyez sur Synchroniser maintenant pour les partager.';
      refreshLabel();
    },
    open: show
  };
})();
