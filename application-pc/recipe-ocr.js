(() => {
  const html = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const units = ['unité','kg','g','L','ml','cl','sachet','boîte','cuillère'];
  const cleanLines = text => String(text || '').split(/\r?\n/).map(x => x.replace(/^\s*[•·▪*-]+\s*/, '').replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
  function ingredientRows(text) {
    const lines = cleanLines(text).filter(line => !/^(ingrédients?|ingredients?|pour\s+\d+\s*(personnes?|portions?)?|préparation|etapes?|étapes?)\s*:?$/i.test(line));
    const parsed = [];
    for (let i=0;i<lines.length;i++) {
      let line=lines[i];
      if (/^\d+(?:[,.]\d+)?\s*(?:kg|g|mg|ml|cl|l|sachet|boîte|cuillères?|c\.?\s*à\s*(?:soupe|café))?$/i.test(line) && lines[i+1]) line += ' ' + lines[++i];
      if (line.includes('|')) { parsed.push(line); continue; }
      const match = line.match(/^(\d+(?:[,.]\d+)?|\d+\s*\/\s*\d+|½|¼|¾)\s*(kg|g|mg|ml|cl|l|sachets?|boîtes?|cuillères?|c\.?\s*à\s*(?:soupe|café))?\s*(?:(?:de|d[’']|du|des|la|le)\s+)?(.+)$/i);
      if (match) {
        let quantity=match[1].replace(',','.');
        if (/^\d+\s*\/\s*\d+$/.test(quantity)) { const [n,d]=quantity.split('/').map(Number); quantity=String(d?n/d:1); }
        else if (quantity==='½') quantity='0.5'; else if (quantity==='¼') quantity='0.25'; else if (quantity==='¾') quantity='0.75';
        const unit=match[2] ? match[2].replace(/s$/i,'').replace(/^c\.?\s*à\s*(soupe|café)$/i,'cuillère') : 'unité';
        parsed.push(`${match[3].trim()} | ${quantity} | ${unit}`);
      } else if (line.length>2 && !/^\d+$/.test(line)) parsed.push(`${line} | 1 | unité`);
    }
    return parsed.join('\n');
  }
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    return new Promise((resolve,reject) => {
      const script=document.createElement('script');
      script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(new Error('Le moteur OCR ne répond pas.'));
      script.onerror=()=>reject(new Error('Connexion au moteur OCR impossible.'));
      document.head.appendChild(script);
    });
  }
  window.launchRecipeImportModal = function() {
    const unitOptions=units.map(u=>`<option>${u}</option>`).join('');
    const body=`<p class="recipe-import-intro">Choisis la capture des ingrédients et celle des étapes, puis lance la reconnaissance. Tu pourras tout relire et corriger avant l’enregistrement.</p>
      <div class="recipe-capture-grid">
        <label class="capture-card"><span>📋</span><b>Capture des ingrédients</b><small>Photo ou image depuis le téléphone</small><input id="recipe-ingredients-image" type="file" accept="image/*" capture="environment" multiple></label>
        <label class="capture-card"><span>📝</span><b>Capture des étapes</b><small>Photo ou image depuis le téléphone</small><input id="recipe-steps-image" type="file" accept="image/*" capture="environment" multiple></label>
      </div>
      <div id="recipe-image-previews" class="recipe-image-previews"></div>
      <div class="ocr-action-row"><button class="btn btn-soft" type="button" id="recipe-run-ocr">✦ Lire les captures</button><span id="recipe-ocr-status" class="muted">Les images sont traitées dans ce navigateur.</span></div>
      <div class="form-grid">
        <div class="field"><label>Nom de la recette</label><input name="name" placeholder="Complété si le titre apparaît sur la capture"></div>
        <div class="field"><label>Catégorie</label><select name="category"><option>Plat</option><option>Entrée</option><option>Dessert</option><option>Petit-déjeuner</option><option>Collation</option><option>Autre</option></select></div>
        <div class="field"><label>Portions</label><input name="servings" type="number" min="1" value="4"></div>
        <div class="field"><label>Préparation (min)</label><input name="prep" type="number" min="0" value="15"></div>
        <div class="field"><label>Cuisson (min)</label><input name="cook" type="number" min="0" value="25"></div>
        <div class="field"><label>Thermomix</label><select name="thermomix"><option value="Non">Non</option><option value="Oui">Oui</option></select></div>
        <div class="field full"><label>Ingrédients reconnus — vérifie les quantités et unités</label><textarea name="ingredients" id="recipe-ocr-ingredients" placeholder="Ex. Farine | 200 | g&#10;Œufs | 2 | unité"></textarea></div>
        <div class="field full"><label>Étapes reconnues — vérifie le texte</label><textarea name="steps" id="recipe-ocr-steps" placeholder="Une étape par ligne"></textarea></div>
        <div class="field full"><label>Notes personnelles</label><textarea name="notes" placeholder="Conservation, source, adaptations…"></textarea></div>
      </div>
      <p class="budget-help">L’OCR télécharge le moteur et le modèle français lors de la première utilisation. Les captures restent dans ton navigateur et ne sont pas envoyées avec la recette.</p>`;
    openModal('Ajouter une recette depuis des captures',body,'Vérifier et enregistrer',form=>{
      const rawIngredients=form.get('ingredients');
      const ingredients=ingredientRows(rawIngredients).split('\n').filter(Boolean).map(line=>{const [name,qty,unit]=line.split('|').map(x=>x.trim());return {name,qty:Number(qty)||0,unit:unit||'unité'};}).filter(x=>x.name);
      const name=String(form.get('name')||'').trim()||'Recette importée';
      state.recipes.push({id:uid(),name,category:form.get('category'),emoji:'🍽️',servings:Number(form.get('servings'))||4,prep:Number(form.get('prep'))||0,cook:Number(form.get('cook'))||0,thermomix:form.get('thermomix')==='Oui',favorite:false,ingredients,steps:cleanLines(form.get('steps')),notes:String(form.get('notes')||'').trim(),source:'Captures importées'});
      save();closeModal();render();toast('Recette enregistrée après vérification');
    });
    const ingInput=$('#recipe-ingredients-image'),stepInput=$('#recipe-steps-image'),preview=$('#recipe-image-previews'),status=$('#recipe-ocr-status'),button=$('#recipe-run-ocr');
    const urls=[];
    function showPreviews(){urls.splice(0).forEach(URL.revokeObjectURL);preview.innerHTML=[...ingInput.files,...stepInput.files].map(file=>{const url=URL.createObjectURL(file);urls.push(url);return `<img src="${url}" alt="Aperçu de ${html(file.name)}">`}).join('')}
    ingInput.addEventListener('change',showPreviews);stepInput.addEventListener('change',showPreviews);
    button.addEventListener('click',async()=>{
      const ingredientsFiles=[...ingInput.files],stepsFiles=[...stepInput.files];
      if(!ingredientsFiles.length&&!stepsFiles.length){status.textContent='Choisis au moins une capture.';return;}
      button.disabled=true;status.textContent='Chargement du moteur OCR…';let worker;
      try {
        const Tesseract=await loadTesseract();worker=await Tesseract.createWorker('fra',1);
        const read=async files=>{let result='';for(const file of files){status.textContent=`Lecture de ${file.name}…`;const {data}=await worker.recognize(file);result+=`\n${data.text||''}`}return result.trim()};
        const ingredientText=await read(ingredientsFiles);const stepText=await read(stepsFiles);
        const ingredientField=$('#recipe-ocr-ingredients'),stepField=$('#recipe-ocr-steps');
        if(ingredientText)ingredientField.value=ingredientRows(ingredientText);
        if(stepText)stepField.value=cleanLines(stepText).join('\n');
        const fullText=`${ingredientText}\n${stepText}`;
        const servings=fullText.match(/(?:pour|pour\s+environ)\s+(\d+)\s*(?:personnes?|portions?)/i);
        if(servings)document.querySelector('#modal-form [name="servings"]').value=servings[1];
        const title=cleanLines(`${stepText}\n${ingredientText}`).find(line=>line.length>3&&!/^(ingrédients?|ingredients?|étapes?|préparation|pour\s+\d+|\d+[.,]?\s*(g|kg|ml|cl|l)\b)/i.test(line));
        const nameField=document.querySelector('#modal-form [name="name"]');if(title&&!nameField.value)nameField.value=title.slice(0,90);
        status.textContent='Lecture terminée. Relis et corrige les champs avant d’enregistrer.';
      } catch(error) { status.textContent=`OCR indisponible : ${error.message} Tu peux toujours saisir ou coller le texte.`; }
      finally {if(worker)await worker.terminate();button.disabled=false;}
    });
  };
})();

