(function(){
  'use strict';
  const POINTS={1:5,2:4,3:3,4:2};
  let queued=false;

  function playerValue(id){
    const key=String(id);
    const live=window.__rplOfficialFasciaById?.[key];
    const player=(window.dbPlayers||[]).find(p=>String(p.id)===key)
      ||(window.calendarPlayers||[]).find(p=>String(p.id)===key);
    const raw=live?.fascia_value??player?.fascia_value;
    if(raw!==undefined&&raw!==null&&Number.isFinite(Number(raw))){
      const n=Number(raw);
      return n>=2&&n<=5?n:null;
    }
    const fascia=Number(live?.fascia??player?.fascia);
    return POINTS[fascia]??null;
  }

  function playerId(node){
    const value=node?.getAttribute('onclick')||'';
    const match=value.match(/openRplPlayerProfile\s*\(\s*['"]?(\d+)/);
    return match?match[1]:null;
  }

  function paintCard(card,anchor,nodes){
    if(!card||!anchor||nodes.length!==4)return;
    const ids=nodes.map(playerId);
    if(ids.some(id=>!id))return;
    const values=ids.map(playerValue);
    if(values.some(value=>value===null))return;
    const coefficient=values.reduce((sum,value)=>sum+value,0)/4;
    let badge=card.querySelector(':scope > .rpl-cal-difficulty');
    if(!badge){
      badge=document.createElement('div');
      badge.className='rpl-cal-difficulty';
      anchor.insertAdjacentElement('afterend',badge);
    }
    const formatted=coefficient.toFixed(2).replace('.',',');
    const text='⚖️ COEFFICIENTE DI DIFFICOLTÀ';
    const html='<span>'+text+'</span><strong>'+formatted+'</strong>';
    if(badge.dataset.value!==formatted){
      badge.innerHTML=html;
      badge.dataset.value=formatted;
      badge.setAttribute('aria-label',text+': '+formatted);
    }
  }

  function refresh(){
    queued=false;
    document.querySelectorAll('.rpl-public-cal-main').forEach(card=>{
      const nodes=[...card.querySelectorAll('.rpl-cal-player')];
      paintCard(card,card.querySelector('.rpl-public-cal-players'),nodes);
    });
    document.querySelectorAll('.rpl-public-cal-item:not(.rpl-cal-history-card)').forEach(card=>{
      const nodes=[...card.querySelectorAll('.rpl-public-cal-team-logos [onclick*="openRplPlayerProfile"]')];
      paintCard(card,card.querySelector('.rpl-public-cal-item-match'),nodes);
    });
  }

  function schedule(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>requestAnimationFrame(refresh));
  }

  function start(){
    if(!document.body)return;
    const version=document.getElementById('rplVersionBadge');
    if(version)version.textContent='RPL v.11.8';
    const observer=new MutationObserver(schedule);
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
    schedule();
    window.addEventListener('load',schedule,{once:true});
    window.addEventListener('rpl:ranking-updated',schedule);
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();