/* RPL 11.2 — fasce ufficiali derivate esclusivamente dalla Classifica Generale */
(function(){
  'use strict';
  const COLORS={1:'#D6A52B',2:'#18C8F0',3:'#16B86A',4:'#A99BD8'};
  const POINTS={1:5,2:4,3:3,4:2};
  let scheduled=false;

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
    const map=window.__rplOfficialFasciaById;
    document.querySelectorAll('img[data-player-profile]').forEach(img=>{
      const f=map[String(img.getAttribute('data-player-profile'))]?.fascia;
      if(!f)return;
      img.classList.add('rpl-fascia-ring');
      img.dataset.fascia=String(f);
      const row=img.closest('tr');
      const badge=row?.querySelector('.fascia-badge');
      if(badge){
        badge.classList.remove('f1','f2','f3','f4');
        badge.classList.add('f'+f);
        badge.textContent='F'+f;
      }
    });
    const personal=document.getElementById('playerLogo');
    const currentId=window.rplCurrentPlayerId;
    const current=map[String(currentId)];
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
  }

  function schedulePaint(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;paint();});
  }

  const original=window.loadRanking;
  if(typeof original==='function'&&!original.__rplOfficialFasce112){
    const wrapped=async function(){
      const result=await original.apply(this,arguments);
      paint();
      return result;
    };
    wrapped.__rplOfficialFasce112=true;
    window.loadRanking=wrapped;
  }

  function start(){
    paint();
    const body=document.getElementById('ranking');
    if(body)new MutationObserver(schedulePaint).observe(body,{childList:true,subtree:true,characterData:true});
    new MutationObserver(schedulePaint).observe(document.body,{childList:true,subtree:true});
    window.addEventListener('load',schedulePaint,{once:true});
    window.addEventListener('rpl:ranking-updated',schedulePaint);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();