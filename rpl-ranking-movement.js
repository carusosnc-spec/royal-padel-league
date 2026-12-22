(function(){
'use strict';
var $=function(id){return document.getElementById(id)}, ready=false, busy=false, cache='', old={general:new Map(),partial:new Map(),bonus:new Map(),beta:new Map()},pointDelta={general:new Map(),partial:new Map(),bonus:new Map(),beta:new Map()};
function style(){if($('rplRankMoveStyle'))return;var s=document.createElement('style');s.id='rplRankMoveStyle';s.textContent='.rpl-rank-move{display:inline-flex;margin-left:5px;font-size:12px;font-weight:900;vertical-align:middle;white-space:nowrap}.rpl-rank-move.up{color:#39d98a}.rpl-rank-move.down{color:#ff5c66}.rpl-rank-move.same,.rpl-rank-move.first{color:#aeb8c4}.rpl-points-move{display:block;font-size:10px;font-weight:800;line-height:1.25;margin-top:2px;white-space:nowrap}.rpl-points-move.up{color:#39d98a}.rpl-points-move.down{color:#ff5c66}.rpl-points-move.same{color:#aeb8c4}#publicPage .rpl-ranking-scroll table th:last-child,#publicPage .rpl-ranking-scroll table td:last-child,#partialPage .rpl-ranking-scroll table th:last-child,#partialPage .rpl-ranking-scroll table td:last-child{display:none!important}';document.head.appendChild(s)}
function annotate(id,map){var body=$(id);if(!ready||!body)return;Array.from(body.rows).forEach(function(row){var im=row.querySelector('[data-player-profile]'),cell=row.cells[0];if(!im||!cell)return;var pid=String(im.getAttribute('data-player-profile')),now=Number((cell.textContent.match(/\d+/)||[])[0]),prev=map.get(pid);if(!now)return;var cls='same',label='=',title='Posizione invariata';if(!prev){cls='first';label='·';title='Nessun confronto disponibile'}else if(now<prev){cls='up';label='▲ '+(prev-now);title='Ha guadagnato '+(prev-now)+' posizioni'}else if(now>prev){cls='down';label='▼ '+(now-prev);title='Ha perso '+(now-prev)+' posizioni'}var b=cell.querySelector('.rpl-rank-move');if(!b){b=document.createElement('span');b.className='rpl-rank-move';cell.appendChild(b)}if(b.className!=='rpl-rank-move '+cls)b.className='rpl-rank-move '+cls;if(b.textContent!==label)b.textContent=label;if(b.title!==title)b.title=title})}
function annotatePoints(id,map){var body=$(id);if(!ready||!body)return;Array.from(body.rows).forEach(function(row){var im=row.querySelector('[data-player-profile]'),cell=row.cells[2];if(!im||!cell)return;var pid=String(im.getAttribute('data-player-profile')),delta=map.get(pid);if(delta===undefined||!Number.isFinite(delta))return;var cls='same',label='＝ 0,00',title='Punti invariati';if(delta>0.0001){cls='up';label='▲ +'+delta.toFixed(2).replace('.',',');title='Ha guadagnato '+delta.toFixed(2).replace('.',',')+' punti'}else if(delta< -0.0001){cls='down';label='▼ '+delta.toFixed(2).replace('.',',');title='Ha perso '+Math.abs(delta).toFixed(2).replace('.',',')+' punti'}var b=cell.querySelector('.rpl-points-move');if(!b){b=document.createElement('span');b.className='rpl-points-move';cell.appendChild(b)}b.className='rpl-points-move '+cls;b.textContent=label;b.title=title})}
function makeTotals(stats,required){var out=new Map();stats.forEach(function(s){var base=s.sets?((s.pt+s.games*.30+s.sets*.10)/s.sets)*10:0;var awards=(required!==undefined&&s.sets<required)?0:(s.sets?s.mvp*1.5+s.imb:0);out.set(String(s.id),base+awards)});return out}
function deltaTotals(before,after){var out=new Map();after.forEach(function(v,k){out.set(k,v-(before.get(k)||0))});return out}
function betaThreshold(){var now=new Date(),releases=[[new Date(2026,8,30,23,59,59,999),5],[new Date(2026,9,31,23,59,59,999),15],[new Date(2026,10,30,23,59,59,999),25],[new Date(2026,11,31,23,59,59,999),35],[new Date(2027,0,31,23,59,59,999),45],[new Date(2027,1,28,23,59,59,999),55],[new Date(2027,2,31,23,59,59,999),65]],v=null;releases.forEach(function(x){if(now>x[0])v=x[1]});return v||0}
function betaTotals(stats,threshold){var out=new Map();stats.forEach(function(s){var real=s.sets>0?((s.pt+s.games*.30+s.sets*.10)/s.sets)*10:0,missing=s.sets>0&&threshold>0?Math.max(0,threshold-s.sets):0,base=s.sets===0?0:(missing===0?real:((real*s.sets)+(Math.min(real,10)*missing))/threshold),total=s.sets===0?0:base+s.mvp*1.5+s.imb;out.set(String(s.id),total)});return out}
function rankBeta(stats,threshold){return new Map(stats.map(function(s){var real=s.sets>0?((s.pt+s.games*.30+s.sets*.10)/s.sets)*10:0,missing=s.sets>0&&threshold>0?Math.max(0,threshold-s.sets):0,base=s.sets===0?0:(missing===0?real:((real*s.sets)+(Math.min(real,10)*missing))/threshold),total=s.sets===0?0:base+s.mvp*1.5+s.imb;return Object.assign({},s,{_beta:total,_base:base})}).sort(function(a,b){return b._beta-a._beta||b._base-a._base||b.sets-a.sets||a.name.localeCompare(b.name,'it')}).map(function(s,i){return[String(s.id),i+1]}))}
function partialRequired(from,to){var rules={'2026-09':['2026-09-15','2026-09-30',5],'2026-10':['2026-10-01','2026-10-31',10],'2026-11':['2026-11-01','2026-11-30',10],'2026-12':['2026-12-01','2026-12-31',10],'2027-01':['2027-01-01','2027-01-31',10],'2027-02':['2027-02-01','2027-02-28',10],'2027-03':['2027-03-01','2027-03-31',10]},r=rules[String(from||'').slice(0,7)];if(!r||from!==r[0]||to!==r[1])return null;var today=new Date();today.setHours(0,0,0,0);return today>new Date(r[1]+'T00:00:00')?r[2]:null}
function explainBonus(){var s=$('bonusSummary');if(!s)return;var id='rplBonusCriteria';var n=$(id);if(!n){n=document.createElement('div');n.id=id;n.style.cssText='margin-top:6px;font-size:12px;line-height:1.45;color:#c7d2df';s.insertAdjacentElement('afterend',n)}var t='Criterio: si sommano i punti dei mesi chiusi (1° 100, 2° 72, 3° 60, 4° 48, 5° 40, 6° 32, 7° 24, 8° 16, 9° 8, 10° 4). Per concorrere al bonus mensile bisogna raggiungere il minimo cumulativo di set previsto per quel mese. Il mese corrente è provvisorio.';if(n.textContent!==t)n.textContent=t}
function paint(){style();var beta=$('betaRanking');if(beta)Array.from(beta.rows).forEach(function(row){if(!row.querySelector('.rpl-rank-move'))row.querySelectorAll('.rpl-beta-move,.rpl-points-move').forEach(function(n){n.remove()})});annotate('ranking',old.general);annotate('partialRanking',old.partial);annotate('bonusRanking',old.bonus);annotate('betaRanking',old.beta);annotatePoints('ranking',pointDelta.general);annotatePoints('partialRanking',pointDelta.partial);annotatePoints('bonusRanking',pointDelta.bonus);annotatePoints('betaRanking',pointDelta.beta);explainBonus()}
async function rows(q){var out=[];for(var n=0;n<30000;n+=750){var r=await q().range(n,n+749);if(r.error)throw r.error;out=out.concat(r.data||[]);if(!r.data||r.data.length<750)break}return out}
function empty(players){return players.filter(function(p){return !p.is_guest}).map(function(p){return{id:Number(p.id),name:p.name,fascia:Number(p.fascia)||4,sets:0,won:0,pt:0,games:0,mvp:0,imb:0}})}
function add(stats,m,mp,sets,aw){var by=new Map(stats.map(function(x){return[x.id,x]})),snap={};mp.filter(function(x){return String(x.match_id)===String(m.id)}).forEach(function(x){snap[String(x.player_id)]=x});sets.filter(function(x){return String(x.match_id)===String(m.id)}).forEach(function(x){var A=[Number(x.pair_a_player_1),Number(x.pair_a_player_2)],B=[Number(x.pair_b_player_1),Number(x.pair_b_player_2)],ga=Number(x.games_a),gb=Number(x.games_b);if(!Number.isFinite(ga)||!Number.isFinite(gb)||ga===gb)return;var win=ga>gb?A:B,lose=ga>gb?B:A,wg=Math.max(ga,gb),lg=Math.min(ga,gb);win.forEach(function(id){var z=by.get(id);if(z){z.sets++;z.won++;z.games+=wg;z.pt+=(Number(snap[lose[0]]&&snap[lose[0]].fascia_value)||0)+(Number(snap[lose[1]]&&snap[lose[1]].fascia_value)||0)}});lose.forEach(function(id){var z=by.get(id);if(z){z.sets++;z.games+=lg}})});aw.filter(function(x){return String(x.match_id)===String(m.id)}).forEach(function(a){var z=by.get(Number(a.player_id)),t=String(a.award_type||'').toUpperCase();if(z&&t==='MVP')z.mvp++;if(z&&t==='IMBATTUTO')z.imb++})}
function rank(stats,kind){var min=typeof window.minSetsRequired==='function'?window.minSetsRequired():null;stats=stats.map(function(s){var base=s.sets?((s.pt+s.games*.30+s.sets*.10)/s.sets)*10:0;return Object.assign({},s,{base:base,total:base+s.mvp*1.5+s.imb,eligible:min===null||s.sets>=min})}).sort(function(a,b){if(kind==='general'&&a.eligible!==b.eligible)return a.eligible?-1:1;return b.total-a.total||b.base-a.base||(kind==='partial'?b.sets-a.sets:0)||a.name.localeCompare(b.name,'it')});return new Map(stats.map(function(s,i){return[String(s.id),i+1]}))}
async function rebuild(force){if(busy)return;busy=true;try{var sb=window.sb,players=window.dbPlayers||[];if(!sb||!players.length)return;var all=await Promise.all([rows(function(){return sb.from('matches').select('id,played_at,approval_status').or('approval_status.eq.confirmed,approval_status.is.null').order('played_at',{ascending:true}).order('id',{ascending:true})}),rows(function(){return sb.from('match_players').select('match_id,player_id,fascia_value')}),rows(function(){return sb.from('sets').select('*').order('set_number')}),rows(function(){return sb.from('match_awards').select('match_id,player_id,award_type')})]);var matches=all[0].filter(function(m){return m.played_at&&['confirmed',null,undefined].includes(m.approval_status)&&String(m.played_at).slice(0,10)>='2026-09-15'}),mp=all[1],sets=all[2],aw=all[3],fromKey=$('partialFrom')&&$('partialFrom').value||'',toKey=$('partialTo')&&$('partialTo').value||'',key=matches.map(function(m){return m.id}).join('|')+'|partial:'+fromKey+':'+toKey;if(!force&&key===cache){ready=true;paint();return}cache=key;
var gs=empty(players),gc=empty(players);matches.slice(0,-1).forEach(function(m){add(gs,m,mp,sets,aw)});matches.forEach(function(m){add(gc,m,mp,sets,aw)});old.general=rank(gs,'general');pointDelta.general=deltaTotals(makeTotals(gs),makeTotals(gc));
var bt=betaThreshold();old.beta=rankBeta(gs,bt);pointDelta.beta=deltaTotals(betaTotals(gs,bt),betaTotals(gc,bt));

// Classifica parziale: baseline immediatamente prima dell'ultima partita nel periodo selezionato.
var from=$('partialFrom')&&$('partialFrom').value,to=$('partialTo')&&$('partialTo').value;old.partial=new Map();
if(from&&to&&from<=to){
 var pm=matches.filter(function(m){var d=String(m.played_at).slice(0,10);return d>=from&&d<=to});
 var ps=empty(players),pb=empty(players);
 pm.forEach(function(m){add(ps,m,mp,sets,aw)});
 pm.slice(0,-1).forEach(function(m){add(pb,m,mp,sets,aw)});
 old.partial=rank(pb,'partial');
 var req=partialRequired(from,to)
 pointDelta.partial=deltaTotals(makeTotals(pb,req===null?undefined:req),makeTotals(ps,req===null?undefined:req));
}

// Classifica bonus: baseline = cumulativo dell'ultimo mese chiuso, come nella versione di ieri.
var now=new Date(),months=[['2026-09-01','2026-09-30',5],['2026-10-01','2026-10-31',15],['2026-11-01','2026-11-30',25],['2026-12-01','2026-12-31',35],['2027-01-01','2027-01-31',45],['2027-02-01','2027-02-28',55],['2027-03-01','2027-03-31',65]],cum={},bonusTotals={},baselineTotals={};
players.filter(function(p){return !p.is_guest}).forEach(function(p){cum[String(p.id)]=0;bonusTotals[String(p.id)]=0;baselineTotals[String(p.id)]=0});
var pointValues=[100,72,60,48,40,32,24,16,8,4];
months.forEach(function(mo){
 if(now<new Date(mo[0]+'T00:00:00'))return;
 var mm=matches.filter(function(m){var d=String(m.played_at).slice(0,10);return d>=mo[0]&&d<=mo[1]}),st=empty(players);
 mm.forEach(function(m){add(st,m,mp,sets,aw)});
 st.forEach(function(z){z.cumSets=(cum[String(z.id)]||0)+z.sets;z.base=z.sets?((z.pt+z.games*.30+z.sets*.10)/z.sets)*10:0;z.total=z.base+z.mvp*1.5+z.imb});
 var closed=now>=new Date(mo[1]+'T23:59:59.999'),threshold=closed?mo[2]:(typeof window.minSetsRequired==='function'?window.minSetsRequired():5);
 var elig=st.filter(function(z){return z.sets>0&&z.cumSets>=threshold}).sort(function(a,b){return b.total-a.total||b.won-a.won||b.sets-a.sets||b.mvp-a.mvp||b.imb-a.imb||b.games-a.games||a.fascia-b.fascia||a.name.localeCompare(b.name,'it')});
 elig.forEach(function(z,i){if(i<10){bonusTotals[String(z.id)]=(bonusTotals[String(z.id)]||0)+pointValues[i];if(closed)baselineTotals[String(z.id)]=(baselineTotals[String(z.id)]||0)+pointValues[i]}});
 st.forEach(function(z){cum[String(z.id)]=(cum[String(z.id)]||0)+z.sets});
});
pointDelta.bonus=deltaTotals(new Map(Object.keys(baselineTotals).map(function(id){return[id,baselineTotals[id]||0]})),new Map(Object.keys(bonusTotals).map(function(id){return[id,bonusTotals[id]||0]})));
old.bonus=new Map(Object.keys(baselineTotals).sort(function(a,b){return baselineTotals[b]-baselineTotals[a]||String((players.find(function(p){return String(p.id)===a})||{}).name||'').localeCompare(String((players.find(function(p){return String(p.id)===b})||{}).name||''),'it')}).map(function(id,i){return[id,i+1]}));

ready=true;paint()
}catch(e){console.warn('[RPL frecce classifica]',e)}finally{busy=false}}
function refresh(){rebuild(false).then(paint)}
function watchRows(id){var root=$(id);if(!root)return;var target=root.tBodies&&root.tBodies[0]?root.tBodies[0]:root;var pending=false;var obs=new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;paint()})});obs.observe(target,{childList:true})}
function init(){refresh();['ranking','partialRanking','bonusRanking','betaRanking'].forEach(watchRows);['partialFrom','partialTo'].forEach(function(id){if($(id))$(id).addEventListener('change',function(){rebuild(true)})});var l=window.loadRanking;if(typeof l==='function')window.loadRanking=async function(){var r=await l.apply(this,arguments);await rebuild(false);return r}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* RPL 11.7 — coefficiente live nelle schede del calendario pubblico */
(function(){
 'use strict';
 var pending=false;
 var pointsByFascia={1:5,2:4,3:3,4:2};
 function style(){
  if(document.getElementById('rplCalendarDifficultyStyle'))return;
  var el=document.createElement('style');el.id='rplCalendarDifficultyStyle';
  el.textContent='.rpl-cal-difficulty{display:flex;flex-direction:column;align-items:center;gap:3px;margin:12px auto;padding:10px 14px;max-width:430px;border:1px solid rgba(255,216,106,.62);border-radius:13px;background:linear-gradient(110deg,rgba(231,185,78,.13),rgba(22,67,94,.36));text-align:center;box-sizing:border-box}.rpl-cal-difficulty span{font-size:10px;font-weight:900;letter-spacing:.11em;color:#ffd86a}.rpl-cal-difficulty strong{font-size:25px;line-height:1.05;font-weight:950;color:#fff}.rpl-cal-difficulty small{font-size:10px;line-height:1.3;color:#aebbc8}.rpl-public-cal-item .rpl-cal-difficulty{width:100%;margin:8px auto 2px;padding:8px 10px}.rpl-public-cal-item .rpl-cal-difficulty strong{font-size:20px}';
  document.head.appendChild(el);
 }
 function playerByName(name){
  var key=String(name||'').trim().toLocaleLowerCase('it');
  if(!key)return null;
  return (window.dbPlayers||[]).find(function(p){return String(p.name||'').trim().toLocaleLowerCase('it')===key;})
   ||(window.calendarPlayers||[]).find(function(p){return String(p.name||'').trim().toLocaleLowerCase('it')===key;})
   ||null;
 }
 function pointValue(name){
  var p=playerByName(name);if(!p)return null;
  var live=(window.__rplOfficialFasciaById||{})[String(p.id)];
  if(live&&Number.isFinite(Number(live.fascia_value))&&Number(live.fascia_value)>=2&&Number(live.fascia_value)<=5)return Number(live.fascia_value);
  if(p.fascia_value!==null&&p.fascia_value!==undefined&&p.fascia_value!==''&&Number.isFinite(Number(p.fascia_value))&&Number(p.fascia_value)>=2&&Number(p.fascia_value)<=5)return Number(p.fascia_value);
  var fascia=Number(live&&live.fascia!==undefined?live.fascia:p.fascia);
  return pointsByFascia[fascia]===undefined?null:pointsByFascia[fascia];
 }
 function namesFor(card){
  if(card.classList.contains('rpl-public-cal-main')){
   return Array.from(card.querySelectorAll('.rpl-cal-player .rpl-cal-name')).map(function(n){return n.textContent.trim()});
  }
  return Array.from(card.querySelectorAll('.rpl-public-cal-team-logos [title]')).map(function(n){return n.getAttribute('title')||''});
 }
 function apply(){
  var root=document.getElementById('publicCalendarContent');if(!root)return;
  style();
  root.querySelectorAll('.rpl-public-cal-main,.rpl-public-cal-item').forEach(function(card){
   var names=namesFor(card);if(names.length!==4)return;
   var vals=names.map(pointValue);if(vals.some(function(v){return v===null}))return;
   var avg=vals.reduce(function(a,b){return a+b},0)/4;
   var formatted=avg.toFixed(2).replace('.',',').replace(/,00$/,'').replace(/(,\\d)0$/,'$1');
   var badge=card.querySelector('.rpl-cal-difficulty');
   if(!badge){
    badge=document.createElement('div');badge.className='rpl-cal-difficulty';
    var anchor=card.querySelector('.rpl-public-cal-players,.rpl-public-cal-item-match');
    if(!anchor)return;
    anchor.insertAdjacentElement('afterend',badge);
   }
   if(badge.dataset.value!==formatted){
    badge.innerHTML='<span>⚖️ COEFFICIENTE DI DIFFICOLTÀ</span><strong>'+formatted+'</strong><small>Media dei punti fascia dei 4 giocatori · scala da 2 a 5</small>';
    badge.dataset.value=formatted;
   }
  });
 }
 function schedule(){
  if(pending)return;pending=true;
  requestAnimationFrame(function(){pending=false;apply()});
 }
 function init(){
  var root=document.getElementById('publicCalendarContent');
  if(root)new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
  var ranking=document.getElementById('ranking');
  if(ranking)new MutationObserver(schedule).observe(ranking,{childList:true,subtree:true,characterData:true});
  schedule();window.addEventListener('hashchange',schedule);window.addEventListener('rpl:ranking-updated',schedule);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* Christmas logo: hat aligned to the upper-left edge of the official crest. */
(function(){
  var apply = function(){
    if(document.getElementById('rplChristmasHatPositionFix')) return;
    var style = document.createElement('style');
    style.id = 'rplChristmasHatPositionFix';
    style.textContent = '.rpl-christmas-logo-wrap .rpl-santa-hat-overlay{width:94px;height:58px;left:calc(50% - 59px);top:-21px;transform:rotate(-7deg);transform-origin:72% 78%}' +
      '@media(max-width:480px){.rpl-christmas-logo-wrap .rpl-santa-hat-overlay{width:88px;height:54px;left:calc(50% - 55px);top:-19px}}';
    document.head.appendChild(style);
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply,{once:true}); else apply();
})();


/* RPL Royal Climb: dopo la conferma ufficiale, richiede al server le notifiche personali di cambio posizione. */
(function(){
  'use strict';
  function install(){
    var original=window.confirmPendingMatch;
    if(typeof original!=='function'||original.__rplRankingPushWrapped)return false;
    var wrapped=async function(matchId){
      await original.apply(this,arguments);
      try{
        var sb=window.sb;
        if(!sb||!sb.from||!sb.functions)return;
        var check=await sb.from('matches').select('id,approval_status').eq('id',matchId).maybeSingle();
        if(check.error)throw check.error;
        if(!check.data||check.data.approval_status!=='confirmed')return;
        var response=await sb.functions.invoke('rpl-notifications',{
          body:{action:'ranking_movement',match_id:Number(matchId)}
        });
        if(response.error)throw response.error;
        var result=response.data||{};
        console.info('[RPL Royal Climb] Esito notifiche cambio posizione:',result);
        var status=document.getElementById('operatorConfirmMsg');
        if(status&&result.ok){
          var extra=' · Cambi posizione: '+Number(result.changed||0)+' · Notifiche personali inviate: '+Number(result.sent||0)+'.';
          if(!status.textContent.includes('Notifiche personali inviate:'))status.textContent+=extra;
        }
      }catch(error){
        console.warn('[RPL Royal Climb] Invio notifiche cambio posizione non riuscito:',error);
        var status=document.getElementById('operatorConfirmMsg');
        if(status&&status.classList.contains('ok'))status.textContent+=' · Verificare notifiche cambio posizione.';
      }
    };
    wrapped.__rplRankingPushWrapped=true;
    window.confirmPendingMatch=wrapped;
    return true;
  }
  if(!install()){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
    else setTimeout(install,0);
  }
})();
