/* RPL — fasce LIVE nelle schede votazioni giocatori
   Usa calculateStandingsBefore() come fonte ufficiale e non altera dbPlayers
   né le fasce storiche delle partite. */
(function(){
  'use strict';
  let running=false, timer=null, lastRun=0;
  const $=id=>document.getElementById(id);

  async function refreshVotingFasce(force){
    const host=$('playerVotingOptions');
    if(!host || !host.querySelector('.rpl-vote-player-name')) return;
    if(running) return;
    if(!force && Date.now()-lastRun<12000) return;
    const profiles=Array.isArray(window.dbPlayers)?window.dbPlayers:[];
    if(!profiles.length || typeof window.calculateStandingsBefore!=='function') return;

    running=true;
    try{
      const standings=await window.calculateStandingsBefore(new Date().toISOString());
      const byId=new Map((standings||[]).map(p=>[String(p.id),p]));
      const byName=new Map(profiles.map(p=>[String(p.name||'').trim(),p]));
      host.querySelectorAll('.rpl-vote-option').forEach(card=>{
        const values=[];
        card.querySelectorAll('.rpl-vote-player-name').forEach(node=>{
          const raw=node.textContent||'';
          const marker=' · Fascia ';
          const pos=raw.lastIndexOf(marker);
          const name=(pos>=0?raw.slice(0,pos):raw).trim();
          const profile=byName.get(name);
          const live=profile?byId.get(String(profile.id)):null;
          const next=live && Number(live.fascia)>=1 && Number(live.fascia)<=4
            ? name+marker+Number(live.fascia)
            : name+marker+'—';
          if(node.textContent!==next) node.textContent=next;
          if(live && Number(live.fascia_value)>0) values.push(Number(live.fascia_value));
        });
        const coeff=card.querySelector('.rpl-vote-live-coeff');
        if(!coeff) return;
        let next='Coefficiente di difficoltà non disponibile';
        if(values.length){
          const avg=values.reduce((a,b)=>a+b,0)/values.length;
          next='Coefficiente di difficoltà attuale: '+avg.toFixed(2)+' · '+values.length+'/4 giocatori';
        }
        if(coeff.textContent!==next) coeff.textContent=next;
      });
      lastRun=Date.now();
      host.dataset.rplLiveFasce='verified';
    }catch(error){
      console.error('RPL: aggiornamento fasce live votazioni non riuscito',error);
      host.querySelectorAll('.rpl-vote-player-name').forEach(node=>{
        const raw=node.textContent||'', marker=' · Fascia ', pos=raw.lastIndexOf(marker);
        const name=(pos>=0?raw.slice(0,pos):raw).trim();
        const next=name+marker+'—';
        if(node.textContent!==next) node.textContent=next;
      });
      host.querySelectorAll('.rpl-vote-live-coeff').forEach(node=>{
        const next='Fasce attuali momentaneamente non disponibili';
        if(node.textContent!==next) node.textContent=next;
      });
    }finally{
      running=false;
    }
  }

  function schedule(force){
    clearTimeout(timer);
    timer=setTimeout(()=>refreshVotingFasce(!!force),250);
  }

  function start(){
    const body=document.body;
    if(!body) return;
    const observer=new MutationObserver(()=>schedule(false));
    observer.observe(body,{childList:true,subtree:true});
    window.addEventListener('rpl:ranking-updated',()=>schedule(true));
    window.addEventListener('focus',()=>schedule(true));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(true);});
    schedule(true);
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();