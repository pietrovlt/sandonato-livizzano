/* Parrocchia San Donato a Livizzano e Santa Maria a Pulica — extra.js
   Aggiunte di dicembre 2026: sottomenu, prossime date degli appuntamenti fissi,
   invio dei moduli per email quando il sito non è pubblicato su Netlify. */
(function(){
  const $ = (s, c=document) => c.querySelector(s);
  const $$ = (s, c=document) => [...c.querySelectorAll(s)];

  /* ---------- Sottomenu sugli schermi touch ----------
     Con il mouse il sottomenu si apre al passaggio. Su tablet e schermi touch
     il primo tocco sulla voce principale apre il sottomenu, il secondo apre la pagina. */
  const wide = () => window.matchMedia('(min-width:1101px)').matches;
  const touch = () => window.matchMedia('(hover:none)').matches;
  const closeAll = () => $$('.menu .has-sub.open').forEach(li => li.classList.remove('open'));
  $$('.menu .has-sub').forEach(li => {
    li.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a || a.parentElement !== li) return;            // solo la voce principale
      if (!wide() || !touch() || li.classList.contains('open')) return;
      e.preventDefault(); e.stopPropagation();
      closeAll(); li.classList.add('open');
    }, true);
  });
  document.addEventListener('click', e => { if (!e.target.closest('.has-sub')) closeAll(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape'){ closeAll(); if (document.activeElement && document.activeElement.closest('.has-sub')) document.activeElement.blur(); } });

  /* ---------- Avvisi a scadenza: data-fino="2027-02-15" li toglie da quel giorno in poi ---------- */
  $$('[data-fino]').forEach(el => { if (new Date() >= new Date(el.dataset.fino + 'T00:00:00')) el.remove(); });

  /* ---------- Appuntamenti fissi: la prossima data ----------
     data-ricorrenza="2-4"    = 2° giovedì del mese (0 domenica … 6 sabato)
     data-ricorrenza="last-5" = ultimo venerdì del mese
     data-ricorrenza="day-27" = ogni 27 del mese
     data-ora="21:00"         = orario (facoltativo)                          */
  const GIORNI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  function occorrenza(regola, anno, mese){
    const [a, b] = regola.split('-');
    if (a === 'day') return new Date(anno, mese, +b);
    if (a === 'last'){ const fine = new Date(anno, mese + 1, 0); return new Date(anno, mese + 1, -((fine.getDay() - (+b) + 7) % 7)); }
    const primo = new Date(anno, mese, 1);
    return new Date(anno, mese, 1 + ((+b) - primo.getDay() + 7) % 7 + ((+a) - 1) * 7);
  }
  function prossima(regola, ora, adesso){
    for (let i = 0; i < 4; i++){
      const d = occorrenza(regola, adesso.getFullYear(), adesso.getMonth() + i);
      const fine = new Date(d);
      if (ora){ const [h, m] = ora.split(':').map(Number); fine.setHours(h + 1, m, 0, 0); } else fine.setHours(23, 59, 59, 0);
      if (fine >= adesso) return d;
    }
    return null;
  }
  function etichetta(d, adesso){
    const oggi = new Date(adesso); oggi.setHours(0, 0, 0, 0);
    const diff = Math.round((d - oggi) / 86400000);
    if (diff === 0) return 'oggi';
    if (diff === 1) return 'domani';
    return GIORNI[d.getDay()] + ' ' + d.getDate() + ' ' + MESI[d.getMonth()];
  }
  const voci = $$('[data-ricorrenza]');
  if (voci.length){
    const adesso = new Date();
    let primo = null;
    voci.forEach(el => {
      const d = prossima(el.dataset.ricorrenza, el.dataset.ora, adesso);
      if (!d) return;
      const quando = new Date(d);
      if (el.dataset.ora){ const [h, m] = el.dataset.ora.split(':').map(Number); quando.setHours(h, m, 0, 0); }
      const out = $('.next', el);
      if (out) out.textContent = 'Prossima data: ' + etichetta(d, adesso);
      if (!primo || quando < primo.quando) primo = {quando, d, el};
    });
    const box = $('[data-prossimo]');
    if (box && primo){
      const titolo = primo.el.dataset.titolo || ($('h4', primo.el) || {}).textContent || '';
      const ora = primo.el.dataset.ora ? ', ore ' + primo.el.dataset.ora.replace(':', '.') : '';
      const t = $('[data-prossimo-titolo]', box), q = $('[data-prossimo-quando]', box);
      if (t) t.textContent = titolo;
      if (q){ const e = etichetta(primo.d, adesso); q.textContent = e.charAt(0).toUpperCase() + e.slice(1) + ora; }
      box.hidden = false;
    }
  }

  /* ---------- Moduli ----------
     Su Netlify i moduli vengono raccolti dal servizio "Forms" (Netlify toglie da solo
     l'attributo data-netlify quando pubblica il sito). Altrove, per esempio su GitHub Pages,
     non c'è nessun servizio che li riceva: il modulo prepara un'email già compilata
     per la segreteria e la apre nell'app di posta di chi scrive. */
  const suNetlify = /(^|\.)netlify\.app$/.test(location.hostname);
  if (!suNetlify) $$('form[data-netlify]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const trappola = form.querySelector('[name="bot-field"]');
      if (trappola && trappola.value) return;
      const a = form.dataset.email || 'sandonatosegreteria@gmail.com';
      const titolo = form.dataset.titolo || 'Richiesta dal sito';
      const righe = [];
      $$('input, select, textarea', form).forEach(f => {
        if (!f.name || f.name === 'bot-field' || f.type === 'hidden' || f.type === 'checkbox') return;
        const v = (f.value || '').trim(); if (!v) return;
        const lab = f.id ? form.querySelector('label[for="' + f.id + '"]') : null;
        righe.push((lab ? lab.textContent.replace('*', '').trim() : f.name) + ': ' + v);
      });
      const testo = titolo + '\n\n' + righe.join('\n');
      let box = $('.form-done', form);
      if (!box){ box = document.createElement('div'); box.className = 'form-done'; box.setAttribute('role', 'status'); form.appendChild(box); }
      box.innerHTML = '<b>Manca solo un passo.</b> Si apre la tua app di posta con la richiesta già scritta: premi «Invia». ' +
        'Se non si apre, copia il testo e spediscilo a <a href="mailto:' + a + '">' + a + '</a>.' +
        '<button type="button" class="copy-btn">Copia il testo</button>';
      $('.copy-btn', box).dataset.copy = testo;
      location.href = 'mailto:' + a + '?subject=' + encodeURIComponent(titolo + ' (dal sito)') + '&body=' + encodeURIComponent(testo);
    });
  });
})();
