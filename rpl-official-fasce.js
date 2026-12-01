/* RPL 11.2 — fasce ufficiali derivate esclusivamente dalla Classifica Generale */
(function(){
  'use strict';
  const POINTS={1:5,2:4,3:3,4:2};
  const COLORS={1:'#D6A52B',2:'#18C8F0',3:'#16B86A',4:'#A99BD8'};
  let scheduled=false;

  function captureInitialValues(){
    (window.dbPlayers||[]).forEach(p=>{
      if(!Object.prototype.hasOwnProperty.call(p,'__rplInitialFascia')){
        p.__rplInitialFascia=p.fascia;
        p.__rplInitialFasciaValue=p.fascia_value;
      }
    });
  }

  function restoreInitialValues(){
    (window.dbPlayers||[]).forEach(p=>{
      if(Object.prototype.hasOwnProperty.call(p,'__rplInitialFascia')){
        p.fascia=p.__rplInitialFascia;
        p.fascia_value=p.__rplInitialFasciaValue;
      }
    });
  }

  function applyDynamicValues(){
    const map=window.__rplOfficialFasciaById||{};
    captureInitialValues();
    (window.dbPlayers||[]).forEach(p=>{
      const official=map[String(p.id)];
      if(!official)return;
      p.fascia=official.fascia;
      p.fascia_value=official.fascia_value;
    });
  }

  function readGeneralRanking(){
    const body=document.getElementById('ranking');
    if(!body)return false;
    const map={};
    Array.from(body.rows||[]).forEach(row=>{
      const img=row.querySelector('img[data-player-profile]');
      if(!img)return;
      const id=String(img.getAttribute('data-player-profile')||'');
      const rank=Number((row.cells[0]?.textContent||'').match(/\d+/)?.[0]);
      if(!id||!Number.isFinite(rank)||rank<1)return;
      const fascia=row.classList.contains('rpl-ineligible')?4:rank<=4?1:rank<=8?2:rank<=12?3:4;
      map[id]={rank,fascia,fascia_value:POINTS[fascia]};
    });
    if(!Object.keys(map).length)return false;
    window.__rplOfficialFasciaById=map;
    return true;
  }

  function paint(){
    if(!readGeneralRanking())return;
    applyDynamicValues();
    const map=window.__rplOfficialFasciaById;
    document.querySelectorAll('img[data-player-profile]').forEach(img=>{
      const f=map[String(img.getAttribute('data-player-profile'))]?.fascia;
      if(!f)return;
      img.classList.add('rpl-fascia-ring');
      img.dataset.fascia=String(f);
      const badge=img.closest('tr')?.querySelector('.fascia-badge');
      if(badge){
        badge.classList.remove('f1','f2','f3','f4');
        badge.classList.add('f'+f);
        badge.textContent='F'+f;
      }
    });
    const personal=document.getElementById('playerLogo');
    const current=map[String(window.rplCurrentPlayerId)];
    if(personal&&current){
      personal.classList.add('rpl-fascia-ring');
      personal.dataset.fascia=String(current.fascia);
      const wrap=personal.closest('.rpl-player-logo-box');
      if(wrap){
        wrap.style.borderColor=COLORS[current.fascia];
        wrap.style.boxShadow='0 0 0 2px '+COLORS[current.fascia]+'55,0 8px 22px rgba(0,0,0,.28)';
      }
    }
    const modal=document.querySelector('.rpl-profile-modal-logo');
    if(modal){
      const title=modal.parentElement?.querySelector('.rpl-profile-modal-title')?.textContent;
      const player=(window.dbPlayers||[]).find(p=>p.name===title);
      const f=player&&map[String(player.id)]?.fascia;
      if(f){
        modal.style.borderColor=COLORS[f];
        modal.style.boxShadow='0 0 0 3px '+COLORS[f]+'55';
      }
    }
    const version=document.getElementById('rplVersionBadge');
    if(version)version.textContent='RPL v.11.2';
    document.documentElement.dataset.rplVersion='11.2';
  }

  function schedulePaint(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;paint();});
  }

  const originalLoad=window.loadRanking;
  if(typeof originalLoad==='function'&&!originalLoad.__rplOfficialFasce112){
    const wrapped=async function(){
      const result=await originalLoad.apply(this,arguments);
      paint();
      return result;
    };
    wrapped.__rplOfficialFasce112=true;
    window.loadRanking=wrapped;
  }

  const originalSave=window.saveMatch;
  if(typeof originalSave==='function'&&!originalSave.__rplOfficialFasce112){
    const wrappedSave=async function(){
      restoreInitialValues();
      try{return await originalSave.apply(this,arguments);}
      finally{applyDynamicValues();paint();}
    };
    wrappedSave.__rplOfficialFasce112=true;
    window.saveMatch=wrappedSave;
  }

  function start(){
    captureInitialValues();
    paint();
    const ranking=document.getElementById('ranking');
    if(ranking)new MutationObserver(schedulePaint).observe(ranking,{childList:true,subtree:true,characterData:true});
    new MutationObserver(schedulePaint).observe(document.body,{childList:true,subtree:true});
    window.addEventListener('load',schedulePaint,{once:true});
    window.addEventListener('rpl:ranking-updated',schedulePaint);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();