/* =========================================================
   Get Home Realty — maps.js  (Leaflet + OpenStreetMap)
   Plots project pins (red) for a city + a filterable directory.
   ========================================================= */
(function(){
  'use strict';
  const ICON=window.GHR.ICON;

  // red location marker
  function redPin(){
    return L.divIcon({
      className:'gh-marker',
      html:`<svg width="30" height="40" viewBox="0 0 24 32" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0z" fill="#C8102E"/>
        <circle cx="12" cy="11.6" r="4.4" fill="#fff"/></svg>`,
      iconSize:[30,40],iconAnchor:[15,40],popupAnchor:[0,-36]
    });
  }

  function rateBand(d){
    if(!d.rateLow) return '';
    if(d.rateLow<5000) return 'lt5';
    if(d.rateLow<8000) return '5to8';
    return 'gt8';
  }
  // --- Representative imagery -------------------------------------------------
  // Real builder photos always win. When a project has no official image, we show
  // a relevant, attractive photo (apartment tower / villa / plot, coastal for Vizag)
  // layered OVER a branded gradient — so if the photo ever fails to load, the
  // gradient shows through and a broken-image icon is impossible.
  const STOCK_GRAD='linear-gradient(135deg,#0e2a3a,#1c4257 55%,#C8102E)';
  const STOCK={
    apartment:['1545324418-cc1a3fa10c00','1560518883-ce09059eeffa','1486406146926-c627a92ad1ab','1512917774080-9991f1c4c750','1600585154340-be6161a56a0c','1494526585095-c41746248156'],
    villa:['1613490493576-7fde63acd811','1564013799919-ab600027ffc6','1600596542815-ffad4c1539a9','1600607687939-ce8a6c25118c','1568605114967-8130f3a36994'],
    plot:['1500382017468-9049fed747ef','1416879595882-3373a0480b5b']
  };
  function uPhoto(id){return 'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=900&q=72';}
  function strHash(s){let h=0;for(let i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))>>>0;}return h;}
  function realImgs(d){return ((window.GHR.GHR_IMAGES||{})[d.id])||((window.GHR.GHR_DETAILS||{})[d.id]||{}).images||[];}
  function stockForDev(d){
    const k=(d.kind||'').toLowerCase();
    const pool=k==='villa'?STOCK.villa:(k==='plot'?STOCK.plot:STOCK.apartment);
    return uPhoto(pool[strHash(d.id)%pool.length]);
  }
  // First real image if present, else a representative photo (never returns '').
  function imgForDev(d){ const r=realImgs(d); return (r&&r[0])?r[0]:stockForDev(d); }
  function isRealImg(d){ const r=realImgs(d); return !!(r&&r[0]); }
  // Full CSS background-image value: representative photos get the gradient fallback layer.
  function bgForDev(d){
    return isRealImg(d) ? "url('"+imgForDev(d)+"')" : "url('"+stockForDev(d)+"'),"+STOCK_GRAD;
  }
  // Gallery: each project's own real images (0–3). Falls back to one representative slide.
  function gallerySlides(d){
    const real=realImgs(d);
    const seen=new Set(); const out=[];
    for(const u of real){ if(u && !seen.has(u)){ seen.add(u); out.push({u,stock:false}); if(out.length===3) break; } }
    if(!out.length) out.push({u:stockForDev(d),stock:true});
    return out;
  }
  function devPopupHtml(d){
    const GHR_TEL='+919963206933';
    const visit = d.website ? `<a class="primary" href="${d.website}" target="_blank" rel="noopener">Visit Project</a>` : '';
    return `<div class="gh-pop gh-pop--dev">
      <div class="pop-img" style="background-image:${bgForDev(d)}"></div>
      <div class="pop-b">
        <div class="pop-kicker">${d.developer}</div>
        <h4>${d.name}</h4>
        <div class="pop-rate">${d.rate}</div>
        <div class="pop-meta">${ICON.pin}<b>${d.area}</b>${d.config?` · ${d.config}`:''} · ${d.sizes}</div>
        ${d.scale && d.scale!=='—' ? `<div class="pop-scale">${d.scale}</div>` : ''}
        ${d.status && d.status!=='—' ? `<div class="pop-tagrow"><span class="pop-tag">${d.status}</span>${d.exp&&d.exp!=='—'?`<span class="pop-tag pop-tag--soft">${d.exp} exp.</span>`:''}</div>` : ''}
        <div class="pop-actions">
          <a class="primary" href="#" onclick="window.GHR.openProjectModalById('${d.id}');return false;">View Details</a>
          ${d.website?`<a href="${d.website}" target="_blank" rel="noopener">Visit</a>`:`<a href="tel:${GHR_TEL}">Call</a>`}
        </div>
      </div></div>`;
  }
  function devCard(d){
    return `<div class="dv" data-id="${d.id}" data-area="${d.area}" data-band="${rateBand(d)}">
      <div class="dv-img">
        <div class="dv-img-bg" style="background-image:${bgForDev(d)}"></div>
        ${d.config?`<span class="dv-config">${d.config}</span>`:''}
        ${d.status && d.status!=='—' ? `<span class="dv-status">${d.status}</span>` : ''}
      </div>
      <div class="dv-body">
        <div class="dv-dev">${d.developer}</div>
        <h4 class="dv-name">${d.name}</h4>
        <div class="dv-rate">${d.rate}</div>
        <div class="dv-meta">${ICON.pin}<span>${d.area}</span></div>
        <div class="dv-specs">
          <span>${ICON.area}${d.sizes}</span>
          ${d.scale && d.scale!=='—' ? `<span>${ICON.building}${d.scale}</span>` : ''}
          ${d.exp && d.exp!=='—' ? `<span>${ICON.shield}${d.exp} experience</span>` : ''}
        </div>
        <span class="dv-more">View details ${ICON.arrow}</span>
      </div>
    </div>`;
  }

  /* ---------------- Project details modal ---------------- */
  let _modal=null,_panel=null,_map=null,_markers={};
  const GHR_TEL='+919963206933', GHR_WA='919963206933';

  function detailFor(d){ return (window.GHR.GHR_DETAILS||{})[d.id]||null; }

  function devModalHtml(d){
    const x=detailFor(d)||{};
    const dev=x.developer||d.developer||'';
    const tags=[];
    if(d.status && d.status!=='—') tags.push(`<span class="pm-tag">${d.status}</span>`);
    if(d.config) tags.push(`<span class="pm-tag pm-tag--soft">${d.config}</span>`);
    let facts=(x.facts||[]).slice();
    if(!facts.length){ // fall back to the basic fields we have
      if(d.area) facts.push(['Locality',d.area]);
      if(d.config) facts.push(['Configuration',d.config]);
      if(d.sizes && d.sizes!=='—' && d.sizes!=='On request') facts.push(['Sizes',d.sizes]);
      if(d.scale && d.scale!=='—') facts.push(['Scale',d.scale]);
      if(d.rate && d.rate!=='On request') facts.push(['Price',d.rate]);
    } else if(d.area && !facts.some(f=>/location|locality/i.test(f[0]))){
      facts.unshift(['Locality',d.area]);
    }
    const factsHtml=facts.length?`<div class="pm-facts">${facts.map(f=>`<div class="pm-fact"><span>${f[0]}</span><b>${f[1]}</b></div>`).join('')}</div>`:'';
    let tableHtml='';
    if(x.unitHead && x.unitRows && x.unitRows.length){
      tableHtml=`<div class="pm-sec"><h4>Configurations</h4><div class="pm-tablewrap"><table class="pm-table"><thead><tr>${x.unitHead.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${x.unitRows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    }
    let clubHtml='';
    if(x.clubLevels && x.clubLevels.length){
      clubHtml=`<div class="pm-sec"><h4>Clubhouse</h4><div class="pm-levels">${x.clubLevels.map(l=>`<div class="pm-level"><span>${l[0]}</span><p>${l[1]}</p></div>`).join('')}</div></div>`;
    } else if(x.clubhouse){
      clubHtml=`<div class="pm-sec"><h4>Clubhouse</h4><p class="pm-text">${x.clubhouse}</p></div>`;
    }
    const amenHtml=(x.amenities&&x.amenities.length)?`<div class="pm-sec"><h4>Amenities</h4><div class="pm-chips">${x.amenities.map(a=>`<span class="pm-chip">${a}</span>`).join('')}</div></div>`:'';
    const locHtml=(x.location&&x.location.length)?`<div class="pm-sec"><h4>Location highlights</h4><div class="pm-loc">${x.location.map(l=>`<div class="pm-locrow"><span>${l[0]}</span><b>${l[1]}</b></div>`).join('')}</div></div>`:'';
    const specHtml=(x.specs&&x.specs.length)?`<div class="pm-sec"><h4>Specifications</h4><ul class="pm-list">${x.specs.map(s=>`<li>${s}</li>`).join('')}</ul></div>`:'';
    const noteHtml=x.note?`<p class="pm-note">${x.note}</p>`:'';
    const rate=(d.rate && d.rate!=='On request')?`<div class="pm-rate">${d.rate}</div>`:'';
    const tagline=x.tagline?`<p class="pm-lead">${x.tagline}</p>`:'';
    const visit=d.website?`<a class="btn btn--sm" href="${d.website}" target="_blank" rel="noopener">Visit Project</a>`:'';
    const callDisp=d.phoneDisp||'';
    const waMsg=encodeURIComponent('Hi, I would like details on '+d.name+' ('+d.area+').');
    const imgs=gallerySlides(d);
    const slides=imgs;
    const hasImg=slides.length>0;
    const multi=slides.length>1;
    const slidesHtml=slides.map((s,i)=>`<div class="pm-slide${s.stock?' pm-slide--stock':''}" style="background-image:${s.stock?`url('${s.u}'),${STOCK_GRAD}`:`url('${s.u}')`}" role="img" aria-label="${d.name} — image ${i+1} of ${slides.length}"></div>`).join('');
    const navHtml=multi?`<button type="button" class="pm-nav pm-prev" data-pm-prev aria-label="Previous image">&#8249;</button><button type="button" class="pm-nav pm-next" data-pm-next aria-label="Next image">&#8250;</button>`:'';
    const dotsHtml=multi?`<div class="pm-dots">${slides.map((_,i)=>`<button type="button" class="pm-dot${i===0?' is-on':''}" data-pm-dot="${i}" aria-label="Go to image ${i+1}"></button>`).join('')}</div>`:'';
    return `
    <button class="pm-close" data-pm-close aria-label="Close details">&times;</button>
    <div class="pm-gallery${hasImg?'':' pm-gallery--empty'}">
      <div class="pm-track" data-pm-track>${slidesHtml}</div>
      <div class="pm-shade"></div>
      <div class="pm-hero-in">
        ${dev?`<div class="pm-kicker">${dev}</div>`:''}
        <h3 class="pm-title">${d.name}</h3>
        ${tags.length?`<div class="pm-tags">${tags.join('')}</div>`:''}
        ${rate}
      </div>
      ${navHtml}
      ${dotsHtml}
    </div>
    <div class="pm-body">
      ${tagline}
      ${factsHtml}
      ${tableHtml}
      ${clubHtml}
      ${amenHtml}
      ${locHtml}
      ${specHtml}
      ${noteHtml}
      <div class="pm-cta">
        ${visit}
        <a class="btn btn--ghost btn--sm" href="tel:${GHR_TEL}">Call${callDisp?` · ${callDisp}`:''}</a>
        <a class="btn btn--ghost btn--sm" href="https://wa.me/${GHR_WA}?text=${waMsg}" target="_blank" rel="noopener">WhatsApp Enquiry</a>
        ${_map?`<button type="button" class="btn btn--ghost btn--sm" data-pm-locate>Locate on map</button>`:''}
      </div>
    </div>`;
  }

  function ensureModal(){
    if(_modal) return;
    _modal=document.createElement('div');
    _modal.className='pm-scrim';
    _modal.innerHTML='<div class="pm-panel" role="dialog" aria-modal="true" aria-label="Project details"></div>';
    document.body.appendChild(_modal);
    _panel=_modal.querySelector('.pm-panel');
    _modal.addEventListener('click',e=>{ if(e.target===_modal||e.target.closest('[data-pm-close]')) closeModal(); });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&_modal.classList.contains('open')) closeModal(); });
  }
  function closeModal(){ if(_modal){ _modal.classList.remove('open'); document.body.style.overflow=''; } }
  function locateOnMap(id){
    closeModal();
    const m=_markers[id];
    if(m&&_map){ _map.flyTo(m.getLatLng(),14,{duration:.6}); m.openPopup(); _map.getContainer().scrollIntoView({behavior:'smooth',block:'center'}); }
  }
  function wireGallery(panel){
    const track=panel.querySelector('[data-pm-track]');
    if(!track) return;
    const slides=[].slice.call(track.children);
    if(slides.length<2) return;
    const dots=[].slice.call(panel.querySelectorAll('[data-pm-dot]'));
    const cur=()=>Math.round(track.scrollLeft/track.clientWidth);
    const go=i=>{ i=Math.max(0,Math.min(slides.length-1,i)); track.scrollTo({left:i*track.clientWidth,behavior:'smooth'}); };
    const prev=panel.querySelector('[data-pm-prev]'), next=panel.querySelector('[data-pm-next]');
    if(prev) prev.addEventListener('click',()=>go(cur()-1));
    if(next) next.addEventListener('click',()=>go(cur()+1));
    dots.forEach((dot,i)=>dot.addEventListener('click',()=>go(i)));
    track.addEventListener('scroll',()=>{ const c=cur(); dots.forEach((dot,i)=>dot.classList.toggle('is-on',i===c)); },{passive:true});
  }
  window.GHR.openProjectModal=function(d){
    if(!d) return;
    ensureModal();
    _panel.innerHTML=devModalHtml(d);
    _panel.scrollTop=0;
    _modal.classList.add('open');
    document.body.style.overflow='hidden';
    wireGallery(_panel);
    const loc=_panel.querySelector('[data-pm-locate]');
    if(loc) loc.addEventListener('click',()=>locateOnMap(d.id));
  };
  window.GHR.openProjectModalById=function(id){
    const d=(window.GHR.GHR_DEVELOPERS||[]).find(x=>x.id===id);
    if(d) window.GHR.openProjectModal(d);
  };

  window.GHR.initCityMap=function(opts){
    // opts: {mapId, center, city, devListId, devFiltersId, devEmptyId}
    if(!document.getElementById(opts.mapId)||typeof L==='undefined')return;
    const devs=(window.GHR.GHR_DEVELOPERS||[]).filter(d=>d.city===opts.city);

    const map=L.map(opts.mapId,{scrollWheelZoom:false}).setView(opts.center,12);
    // Satellite imagery (Esri World Imagery) + place-name/road labels on top
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{
      attribution:'Imagery &copy; Esri, Maxar, Earthstar Geographics',maxZoom:19}).addTo(map);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png',{
      attribution:'&copy; OpenStreetMap &copy; CARTO',maxZoom:19,pane:'overlayPane',className:'gh-map-labels'}).addTo(map);
    map.on('click',()=>map.scrollWheelZoom.enable());
    map.on('mouseout',()=>map.scrollWheelZoom.disable());

    const devList=opts.devListId&&document.getElementById(opts.devListId);
    if(!devs.length)return;

    const devMarkers={};
    devs.forEach(d=>{
      const m=L.marker([d.lat,d.lng],{icon:redPin()}).addTo(map);
      m.bindPopup(devPopupHtml(d),{closeButton:true,maxWidth:260});
      m.on('mouseover',()=>m.openPopup());
      m.on('click',()=>{map.flyTo(m.getLatLng(),Math.max(map.getZoom(),14),{duration:.5});m.openPopup();});
      devMarkers[d.id]=m;
    });
    _map=map; _markers=devMarkers;

    if(devList){
      devList.innerHTML=devs.map(devCard).join('');
      devList.querySelectorAll('.dv').forEach(card=>{
        card.addEventListener('click',e=>{
          if(e.target.closest('a'))return;
          const id=card.dataset.id;
          devList.querySelectorAll('.dv').forEach(c=>c.classList.remove('active'));
          card.classList.add('active');
          const d=devs.find(x=>x.id===id);
          window.GHR.openProjectModal(d);
        });
      });
    }

    const dwrap=opts.devFiltersId&&document.getElementById(opts.devFiltersId);
    if(dwrap){
      const areaSel=dwrap.querySelector('[data-df="area"]');
      if(areaSel){
        [...new Set(devs.map(d=>d.area))].sort().forEach(a=>{
          const o=document.createElement('option');o.value=a;o.textContent=a;areaSel.appendChild(o);
        });
      }
      const dapply=()=>{
        const fa=dwrap.querySelector('[data-df="area"]'),fb=dwrap.querySelector('[data-df="band"]');
        let shown=0;
        devs.forEach(d=>{
          let vis=true;
          if(fa&&fa.value&&d.area!==fa.value)vis=false;
          if(fb&&fb.value&&rateBand(d)!==fb.value)vis=false;
          const m=devMarkers[d.id];if(m){vis?m.addTo(map):map.removeLayer(m)}
          const card=devList&&devList.querySelector(`.dv[data-id="${d.id}"]`);if(card)card.style.display=vis?'':'none';
          if(vis)shown++;
        });
        const empty=opts.devEmptyId&&document.getElementById(opts.devEmptyId);
        if(empty)empty.style.display=shown?'none':'block';
      };
      dwrap.querySelectorAll('[data-df]').forEach(s=>s.addEventListener('change',dapply));
    }

    // deep link: ?project=<id> opens that project's modal (e.g. from homepage featured)
    try{
      const pid=new URLSearchParams(window.location.search).get('project');
      if(pid){ const d=devs.find(x=>x.id===pid); if(d) setTimeout(()=>window.GHR.openProjectModal(d),250); }
    }catch(e){}
  };
})();
