(() => {
  const key = 'maison-food-v1';
  const open = () => {
    let root = document.getElementById('backup-overlay');
    if (!root) { root = document.createElement('div'); root.id = 'backup-overlay'; root.className = 'modal-backdrop'; document.body.append(root); }
    root.innerHTML = `<section class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>Sauvegarde locale</h2><button class="modal-close" aria-label="Fermer">×</button></div><p>Les données restent sur cet ordinateur. Vous pouvez télécharger une copie ou restaurer une sauvegarde JSON.</p><div class="modal-footer"><button class="btn btn-primary" data-backup="export">Télécharger la sauvegarde</button><label class="btn">Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-backup="import" hidden></label></div></section>`;
    root.onclick = event => { if (event.target === root || event.target.closest('.modal-close')) root.remove(); };
    root.querySelector('[data-backup="export"]').onclick = () => {
      const raw = localStorage.getItem(key);
      if (!raw) { alert('Aucune donnée locale à sauvegarder.'); return; }
      const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'gestion-de-la-maison-sauvegarde.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    root.querySelector('[data-backup="import"]').onchange = async event => {
      const file = event.target.files?.[0]; if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!Array.isArray(data.products) || !Array.isArray(data.recipes)) throw new Error('Fichier invalide');
        if (!confirm('Remplacer les données de cet ordinateur par cette sauvegarde ?')) return;
        localStorage.setItem(key, JSON.stringify(data)); location.reload();
      } catch (error) { alert(`Restauration impossible : ${error.message}`); }
    };
  };
  document.addEventListener('DOMContentLoaded', () => document.getElementById('backup-open')?.addEventListener('click', open));
})();

