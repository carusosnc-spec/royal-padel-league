(function(){
  'use strict';
  const POINTS={1:5,2:4,3:3,4:2};
  let queued=false;

  function installStyle(){
    if(document.getElementById('rplCalendarDifficultyStableStyle'))return;
    const style=document.createElement('style');
    style.id='rplCalendarDifficultyStableStyle';
    style.textContent=
      '.rpl-cal-difficulty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;width:100%;max-width:430px;min-width:0;margin:10px auto;padding:9px 12px;border:1px solid rgba(255,216,106,.62);border-radius:13px;background:linear-gradient(110deg,rgba(231,185,78,.13),rgba(22,67,94,.36));text-align:center;position:relative;}' +
      '.rpl-cal-difficulty span{font-size:10px;font-weight:900;letter-spacing:.11em;color:#ffd86a;}' +
      '.rpl-cal-difficulty strong{font-size:23px;line-height:1.05;font-weight:950;color:#fff;}' +
      '.rpl-public-cal-item > .rpl-cal-difficulty{grid-column:1/-1;justify-self:stretch;width:100%;max-width:none;margin:8px 0 2px;}' +
      '.rpl-public-cal-main > .rpl-cal-difficulty{width:100%;max-width:430px;}';
    document.head.appendChild(style);
  }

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
    const match=value.match(/openRplPlayerProfile\\s*\\(\\s*['"]?(\\d+)/);
    return match?match[1]:null;
  }

  function paintCard(card,anchor,nodes){
    if(!card||!anchor||nodes.length!==4)return;
    const ids=nodes.map(playerId);
    if(ids.some(id=>!id))return;
    const values=ids.map(playerValue);
    if(values.some(value=>value===null))return;
    const coefficient=values.reduce((sum,value)=>sum+value,0)/4;
    let badge=card.querySelector('.rpl-cal-difficulty');
    if(!badge){
      badge=document.createElement('div');
      badge.className='rpl-cal-difficulty';
      anchor.insertAdjacentElement('afterend',badge);
    }
    const formatted=coefficient.toFixed(2).replace('.',',');
    const title='⚖️ COEFFICIENTE DI DIFFICOLTÀ';
    if(badge.dataset.value!==formatted){
      badge.innerHTML='<span>'+title+'</span><strong>'+formatted+'</strong>';
      badge.dataset.value=formatted;
      badge.setAttribute('aria-label',title+': '+formatted);
    }
  }

  function refresh(){
    queued=false;
    installStyle();
    document.querySelectorAll('.rpl-public-cal-main').forEach(card=>{
      paintCard(card,card.querySelector('.rpl-public-cal-players'),[...card.querySelectorAll('.rpl-cal-player')]);
    });
    document.querySelectorAll('.rpl-public-cal-item:not(.rpl-cal-history-card)').forEach(card=>{
      paintCard(card,card.querySelector('.rpl-public-cal-item-match'),[...card.querySelectorAll('.rpl-public-cal-team-logos [onclick*="openRplPlayerProfile"]')]);
    });
  }

  function schedule(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(refresh);
  }

  function start(){
    if(!document.body)return;
    const version=document.getElementById('rplVersionBadge');
    if(version)version.textContent='RPL v.11.9';
    const root=document.getElementById('publicCalendarContent')||document.body;
    const observer=new MutationObserver(records=>{
      if(records.some(record=>{
        const target=record.target;
        return !(target.nodeType===1&&target.closest&&target.closest('.rpl-cal-difficulty'));
      }))schedule();
    });
    observer.observe(root,{childList:true,subtree:true});
    schedule();
    window.addEventListener('load',schedule,{once:true});
    window.addEventListener('rpl:ranking-updated',schedule);
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();