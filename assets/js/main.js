/* Parrocchia San Donato a Livizzano e Santa Maria a Pulica — main.js */
(function(){
  const $ = (s, c=document) => c.querySelector(s);
  const $$ = (s, c=document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Page transition ---------- */
  const veil = $('.veil');
  $$('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel') || a.target === '_blank') return;
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || reduce || !veil) return;
      e.preventDefault();
      veil.classList.add('leave');
      setTimeout(() => location.href = href, 420);
    });
  });
  window.addEventListener('pageshow', e => { if (e.persisted && veil) veil.classList.remove('leave'); });

  /* ---------- Header ---------- */
  const header = $('.site-header');
  const onScroll = () => {
    const y = window.scrollY;
    header && header.classList.toggle('scrolled', y > 40);
    const tt = $('.to-top'); tt && tt.classList.toggle('show', y > 700);
  };
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
  const burger = $('.burger');
  burger && burger.addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $$('.menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  const tt = $('.to-top'); tt && tt.addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
  }, {threshold:.15, rootMargin:'0px 0px -40px 0px'});
  $$('.reveal, .reveal-img, .tl-item').forEach(el => io.observe(el));

  /* ---------- Counters ---------- */
  const cio = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, end = +el.dataset.count, dur = 1800, t0 = performance.now();
      const tick = t => { const p = Math.min((t - t0) / dur, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (el.dataset.suffix || ''); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick); cio.unobserve(el);
    });
  }, {threshold:.6});
  $$('[data-count]').forEach(el => { if (!reduce){ el.textContent = '0' + (el.dataset.suffix||''); cio.observe(el);} });

  /* ---------- Hero: stars + rising light particles ---------- */
  const stars = $('.stars');
  if (stars){ for (let i=0;i<70;i++){ const s=document.createElement('i'); s.style.left=Math.random()*100+'%'; s.style.top=Math.random()*55+'%'; s.style.animationDelay=(Math.random()*4)+'s'; s.style.opacity=Math.random(); stars.appendChild(s);} }
  const hero = $('.hero');
  if (hero && !reduce){
    for (let i=0;i<22;i++){
      const p=document.createElement('span'); p.className='particle';
      const size = 3 + Math.random()*6;
      p.style.cssText = `left:${Math.random()*100}%;width:${size}px;height:${size}px;animation-duration:${12+Math.random()*16}s;animation-delay:${-Math.random()*20}s`;
      hero.appendChild(p);
    }
    // gentle parallax on hills
    const layers = $$('.hills [data-depth]');
    window.addEventListener('scroll', () => {
      const y = window.scrollY; if (y > window.innerHeight) return;
      layers.forEach(l => l.style.transform = `translateY(${y * l.dataset.depth}px)`);
      const hc = $('.hero-content'); if (hc){ hc.style.transform = `translateY(${y*.25}px)`; hc.style.opacity = 1 - y/700; }
    }, {passive:true});
  }

  /* ---------- Orari: schedule logic ---------- */
  const DAYS = ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];
  const MONTHS = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const isFirstFriday = d => d.getDay()===5 && d.getDate() <= 7;
  const isLastFriday  = d => { if (d.getDay()!==5) return false; const n=new Date(d); n.setDate(d.getDate()+7); return n.getMonth()!==d.getMonth(); };
  /* Orari speciali per date precise: hanno la precedenza sull'orario della settimana.
     Giubileo della parrocchia, 6 – 14 febbraio 2027 (dal Calendario giubilare).
     Le domeniche tengono anche le Messe dell'orario ordinario. Per togliere o cambiare
     un giorno basta modificare la riga; passata la data non serve fare nulla. */
  const SPECIALI = {
    '2027-02-06': ['18:00'],
    '2027-02-07': ['08:00','11:00','18:00'],
    '2027-02-08': ['18:00'],
    '2027-02-09': ['18:00'],
    '2027-02-10': ['18:00'],
    '2027-02-11': ['17:30'],
    '2027-02-12': ['18:00'],
    '2027-02-13': ['18:00'],
    '2027-02-14': ['08:00','11:00','18:00']
  };
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  function massesFor(d){
    const sp = SPECIALI[dayKey(d)]; if (sp) return sp;
    switch(d.getDay()){
      case 0: return ['08:00','11:00','18:00'];
      case 2: case 3: case 4: case 6: return ['18:00'];
      case 5: return (isFirstFriday(d)||isLastFriday(d)) ? ['21:00'] : [];
      default: return [];
    }
  }
  // church opening hours [open, close] (minutes)
  const OPEN = {0:[[480,1140]],1:[[480,1080]],2:[[480,1140]],3:[[480,1140]],4:[[480,1140]],5:[[480,1110]],6:[[840,1140]]};
  const toMin = s => { const [h,m]=s.split(':').map(Number); return h*60+m; };

  function nextMass(now){
    for (let add=0; add<21; add++){
      const d = new Date(now); d.setDate(now.getDate()+add); d.setHours(0,0,0,0);
      for (const t of massesFor(d)){
        const start = new Date(d); start.setHours(...t.split(':').map(Number));
        const end = new Date(start.getTime() + 55*60000);
        if (end > now) return {start, t, ongoing: start <= now, add};
      }
    }
  }
  function label(n){
    if (n.add===0) return 'Oggi';
    if (n.add===1) return 'Domani';
    return `${DAYS[n.start.getDay()]} ${n.start.getDate()} ${MONTHS[n.start.getMonth()]}`;
  }
  const now = new Date();
  const nm = $('[data-next-mass]');
  if (nm){
    const n = nextMass(now);
    if (n){
      $('[data-nm-when]').textContent = n.ongoing ? 'In corso ora' : `${label(n)}, ore ${n.t}`;
      const diff = Math.round((n.start - now)/60000);
      let sub = '';
      if (n.ongoing) sub = 'La Santa Messa è iniziata alle ' + n.t;
      else if (diff < 60) sub = `Tra ${diff} minuti`;
      else if (diff < 24*60) sub = `Tra ${Math.floor(diff/60)} ore e ${diff%60} minuti`;
      else sub = 'Chiesa di San Donato a Livizzano';
      $('[data-nm-sub]').textContent = sub;
    }
    const mins = now.getHours()*60 + now.getMinutes();
    const open = (OPEN[now.getDay()]||[]).some(([a,b]) => mins>=a && mins<b);
    const st = $('[data-church-status]');
    if (st){ st.textContent = open ? 'Aperta ora' : 'Chiusa ora'; const s2=$('[data-church-sub]'); if (s2){ const r=(OPEN[now.getDay()]||[])[0]; s2.textContent = r ? `Oggi ${String(Math.floor(r[0]/60)).padStart(2,'0')}:00 – ${String(Math.floor(r[1]/60)).padStart(2,'0')}:${String(r[1]%60).padStart(2,'0')}` : ''; } }
    const sun = $('[data-today]'); if (sun){ const list = massesFor(now); sun.textContent = list.length ? list.join(' · ') : 'Nessuna Messa'; }
  }
  // highlight today on Orari page
  $$('.day[data-dow]').forEach(el => {
    if (+el.dataset.dow === now.getDay()){ el.classList.add('today'); const tag=document.createElement('span'); tag.className='today-tag'; tag.textContent='Oggi'; el.appendChild(tag); }
  });
  $$('tr[data-dow]').forEach(el => { if (+el.dataset.dow === now.getDay()) el.classList.add('is-today'); });
  // Friday note
  const fri = $('[data-friday]');
  if (fri){
    // find next first/last Friday
    for (let add=0; add<40; add++){ const d=new Date(now); d.setDate(now.getDate()+add); if (isFirstFriday(d)||isLastFriday(d)){ fri.textContent = `Prossima: ${add===0?'oggi':DAYS[5]+' '+d.getDate()+' '+MONTHS[d.getMonth()]}`; break; } }
  }

  /* ---------- Tabs ---------- */
  $$('[data-tabs]').forEach(group => {
    const tabs = $$('.tab', group), panels = $$('.tab-panel', group);
    tabs.forEach((t,i) => t.addEventListener('click', () => {
      tabs.forEach(x=>x.classList.remove('active')); panels.forEach(x=>x.classList.remove('active'));
      t.classList.add('active'); panels[i].classList.add('active');
    }));
  });

  /* ---------- Timeline progress ---------- */
  const tl = $('.timeline'), bar = $('.timeline .progress');
  if (tl && bar){
    const upd = () => { const r = tl.getBoundingClientRect(); const vh = window.innerHeight; const p = Math.min(Math.max((vh*.6 - r.top) / r.height, 0), 1); bar.style.height = (p*100)+'%'; };
    window.addEventListener('scroll', upd, {passive:true}); upd();
  }

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
})();

/* ---------- Bacheca, video, lightbox, form prefill ---------- */
(function(){
  const $ = (s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
  const MESI=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const fmt = d => { const x=new Date(d+'T12:00:00'); return isNaN(x)?'':`${x.getDate()} ${MESI[x.getMonth()]} ${x.getFullYear()}`; };
  const esc = t => String(t||'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ICON = {Avvisi:'M12 3v2M5 10a7 7 0 0 1 14 0c0 5 2 6 2 6H3s2-1 2-6zM10 20a2 2 0 0 0 4 0', Eventi:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', Locandine:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5', Notizie:'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 9h6M7.5 12.5h6'};
  const posts = (window.BACHECA||[]);
  function card(p, i){
    const icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[p.categoria]||ICON.Notizie}"/></svg>`;
    const media = p.immagine
      ? `<button class="post-media" data-lightbox="${esc(p.immagine)}" aria-label="Ingrandisci immagine"><img src="${esc(p.immagine)}" alt="${esc(p.titolo)}" loading="lazy"></button>`
      : `<div class="post-media post-graphic cat-${esc(p.categoria)}">${icon}<span>${esc(p.quando || fmt(p.data))}</span></div>`;
    return `<article class="post reveal" data-cat="${esc(p.categoria)}" style="transition-delay:${(i%3)*.08}s">${media}
      <div class="post-body"><div class="post-meta"><span class="chip">${esc(p.categoria)}</span><time>${esc(fmt(p.data))}</time></div>
      <h3>${esc(p.titolo)}</h3><p>${esc(p.testo)}</p>
      ${p.link?`<a class="more" href="${esc(p.link)}">${esc(p.linkTesto||'Scopri di più')} →</a>`:''}</div></article>`;
  }
  $$('[data-posts]').forEach(box=>{
    const n = box.dataset.posts==='all' ? posts.length : +box.dataset.posts;
    box.innerHTML = posts.slice(0,n).map(card).join('') || '<p>Nessun avviso al momento.</p>';
    const io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }),{threshold:.1});
    $$('.post',box).forEach(el=>io.observe(el));
  });
  const fl = $('[data-filters]');
  if (fl) $$('.tab',fl).forEach(b=>b.addEventListener('click',()=>{
    $$('.tab',fl).forEach(x=>x.classList.remove('active')); b.classList.add('active');
    $$('.post').forEach(p=>{ const show = b.dataset.f==='Tutti' || p.dataset.cat===b.dataset.f; p.style.display = show?'':'none'; if(show) p.classList.add('in'); });
  }));

  // lightbox
  document.addEventListener('click', e=>{
    const t = e.target.closest('[data-lightbox]'); if(!t) return;
    const lb = document.createElement('div'); lb.className='lightbox';
    lb.innerHTML = `<img src="${esc(t.dataset.lightbox)}" alt=""><button aria-label="Chiudi">×</button>`;
    document.body.appendChild(lb); requestAnimationFrame(()=>lb.classList.add('open'));
    const close = ()=>{ lb.classList.remove('open'); setTimeout(()=>lb.remove(),300); document.removeEventListener('keydown',k); };
    const k = ev=>{ if(ev.key==='Escape') close(); };
    lb.addEventListener('click', close); document.addEventListener('keydown',k);
  });

  // youtube facade
  $$('[data-yt]').forEach(b=>b.addEventListener('click',()=>{
    const f=document.createElement('iframe');
    f.src=`https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.allow='autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen=true; f.title=b.getAttribute('aria-label');
    b.replaceWith(Object.assign(document.createElement('div'),{className:'video playing'})); 
    const holder=$$('.video.playing').pop(); holder.appendChild(f);
  }));

  // form prefill ?oggetto=volontario
  const sel = $('#oggetto'); const q = new URLSearchParams(location.search).get('oggetto');
  if (sel && q){ const o=[...sel.options].find(o=>o.value===q); if(o) sel.value=q; }
})();

/* ---------- Hero: drone video loop (self-hosted mp4) ---------- */
(function(){
  const v = document.querySelector('.hero-mp4'); if (!v) return;
  const hero = v.closest('.hero');
  const mobile = window.matchMedia('(max-width:700px)').matches;
  v.muted = true; v.defaultMuted = true; v.setAttribute('muted','');
  v.src = mobile ? v.dataset.srcMobile : v.dataset.srcDesktop;
  const on = () => hero.classList.add('video-on');
  v.addEventListener('playing', on, {once:true});
  const tryPlay = () => { const p = v.play(); if (p && p.catch) p.catch(()=>{}); };
  tryPlay();
  // iOS low-power mode blocks autoplay: start on first touch
  window.addEventListener('touchstart', tryPlay, {once:true, passive:true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tryPlay(); });
})();

/* copy IBAN */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const t = b.dataset.copy;
  const ok = () => { const o = b.textContent; b.textContent = 'Copiato ✓'; setTimeout(() => b.textContent = o, 1800); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok).catch(()=>{}); else { const i=document.createElement('textarea'); i.value=t; document.body.appendChild(i); i.select(); try{document.execCommand('copy'); ok();}catch(_){} i.remove(); }
});
