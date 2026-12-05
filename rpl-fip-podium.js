(function(){
  'use strict';
  function install(){
    const page=document.getElementById('royalFipBetaPage');
    const body=document.getElementById('royalFipBetaRanking');
    if(!page||!body)return false;
    if(!document.getElementById('rpl-fip-podium-nick-style')){
      const style=document.createElement('style');
      style.id='rpl-fip-podium-nick-style';
      style.textContent=`
        #royalFipBetaPage .rpl-fip-player-nick{color:#ffd86a!important;font-weight:700!important}
        #royalFipBetaPage tbody tr.rpl-fip-podium-1 td{background:linear-gradient(90deg,rgba(234,179,8,.16),rgba(234,179,8,.025))!important;border-top:1px solid rgba(234,179,8,.55);border-bottom:1px solid rgba(234,179,8,.38)}
        #royalFipBetaPage tbody tr.rpl-fip-podium-1 td:first-child{box-shadow:inset 4px 0 #d97706;color:#ffdf70}
        #royalFipBetaPage tbody tr.rpl-fip-podium-2 td{background:linear-gradient(90deg,rgba(203,213,225,.13),rgba(203,213,225,.02))!important;border-top:1px solid rgba(203,213,225,.4);border-bottom:1px solid rgba(203,213,225,.28)}
        #royalFipBetaPage tbody tr.rpl-fip-podium-2 td:first-child{box-shadow:inset 4px 0 #94a3b8;color:#cbd5e1}
        #royalFipBetaPage tbody tr.rpl-fip-podium-3 td{background:linear-gradient(90deg,rgba(194,65,12,.15),rgba(194,65,12,.02))!important;border-top:1px solid rgba(194,65,12,.4);border-bottom:1px solid rgba(194,65,12,.28)}
        #royalFipBetaPage tbody tr.rpl-fip-podium-3 td:first-child{box-shadow:inset 4px 0 #c2410c;color:#fb923c}
      `;
      document.head.appendChild(style);
    }
    function paint(){
      const rows=Array.from(body.querySelectorAll('tr'));
      rows.forEach((row,index)=>{
        row.classList.remove('rpl-fip-podium-1','rpl-fip-podium-2','rpl-fip-podium-3');
        if(index<3)row.classList.add('rpl-fip-podium-'+(index+1));
      });
    }
    paint();
    if(!body.dataset.podiumObserver){
      new MutationObserver(paint).observe(body,{childList:true});
      body.dataset.podiumObserver='1';
    }
    return true;
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
  const retry=new MutationObserver(()=>{if(install())retry.disconnect()});
  retry.observe(document.documentElement,{childList:true,subtree:true});
})();
