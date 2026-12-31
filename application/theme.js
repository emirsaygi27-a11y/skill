// Habillage Skill des résultats : mêmes résultats Google, design Skill
const fs=require('fs'),path=require('path');
const LOGO=fs.readFileSync(path.join(__dirname,'icon.svg'),'utf8').replace('width="512" height="512"','width="38" height="38"');
const ICONE='data:image/svg+xml,'+encodeURIComponent(LOGO);
const CSS=`
*,*::before,*::after,::placeholder{font-style:italic!important}
html,body{background:#f5f9f7!important}
#searchform,.sfbg,#appbar,#top_nav{background:#f5f9f7!important}
#cnt,#main,#rcnt{background:transparent!important}
#logo>*{visibility:hidden}
#logo{background:url("${ICONE}") center/contain no-repeat}
.RNNXgb{border:1.5px solid #12b76a!important;background:#fff!important;box-shadow:0 4px 16px #12b76a1f!important}
.RNNXgb:focus-within{box-shadow:0 0 0 4px #c9f7dd!important}
.skill-card{background:#fff;border:1px solid #dfe9e4;border-radius:18px;padding:18px 20px!important;margin:0 -20px 16px!important;box-shadow:0 2px 10px #0f3d270f;transition:border-color .2s,box-shadow .2s}
.skill-card:hover{border-color:#12b76a;box-shadow:0 10px 26px #12b76a24}
#search a h3,#search a [role=heading]{color:#05603a!important;font-weight:700!important}
#search a:hover h3,#search a:hover [role=heading]{text-decoration:underline}
#search img{border-radius:10px}
#skill-chip{position:fixed;right:18px;bottom:16px;z-index:9999;display:flex;align-items:center;gap:8px;background:#101312;color:#fff;border-radius:999px;padding:7px 16px 7px 8px;font:13px 'Segoe UI',sans-serif;pointer-events:none}
`;
const JS=`(()=>{
  if(document.getElementById('skill-chip'))return;
  const chip=document.createElement('div');chip.id='skill-chip';
  const img=new Image();img.src=${JSON.stringify(ICONE)};img.width=24;img.height=24;
  chip.append(img,'Skill · résultats Google');document.body.append(chip);
  // une carte seulement autour d'un vrai résultat : jamais autour d'un bloc vide
  const cartes=()=>{let blocs=document.querySelectorAll('#rso .MjjYud');if(!blocs.length)blocs=document.querySelectorAll('#rso>div');
    blocs.forEach(b=>b.classList.toggle('skill-card',b.offsetHeight>50&&b.innerText.trim().length>40&&!!b.querySelector('a[href]')))};
  let attente;new MutationObserver(()=>{clearTimeout(attente);attente=setTimeout(cartes,150)}).observe(document.body,{childList:true,subtree:true});
  cartes();setTimeout(cartes,1200);
})()`;
// uniquement la page de résultats, jamais les pages de connexion
const estResultats=u=>{try{const x=new URL(u);return/^www\.google\.[a-z.]+$/.test(x.hostname)&&x.pathname==='/search'}catch{return false}};
module.exports=c=>c.on('dom-ready',()=>{if(!estResultats(c.getURL()))return;c.insertCSS(CSS).catch(()=>{});c.executeJavaScript(JS).catch(()=>{})});
