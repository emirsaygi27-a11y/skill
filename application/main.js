const {app,BrowserWindow,ipcMain,session,Menu,MenuItem,clipboard,shell,dialog}=require('electron');
const path=require('path');
const habille=require('./theme');
// les sites voient un navigateur classique
app.userAgentFallback=app.userAgentFallback.replace(/\s(Electron|skill)\/[\d.]+/gi,'');
const DANGER=/free-?robux|robux-?gratuit|free-?v-?bucks|v-?bucks-?gratuit|executor|keygen|crack(ed)?-|malware|phishing|testsafebrowsing/i;
const autorises=new Set(),fichiers=new Map();let nDl=0;
const BAD=/porn|xxx|xvideos|xnxx|xhamster|redtube|youporn|hentai|onlyfans|chaturbate|brazzers|stripchat|spankbang/i;
let win;
// Bloque les sites pour adultes, alerte sur les sites suspects, suit les téléchargements
const prets=new WeakSet();
function prepare(s){if(prets.has(s))return;prets.add(s);
  s.webRequest.onBeforeRequest((d,cb)=>{let x;try{x=new URL(d.url)}catch{return cb({})}
    const page=d.resourceType==='mainFrame';
    if(BAD.test(x.hostname)||(page&&BAD.test(d.url)))return cb({cancel:true});
    if(page&&d.webContentsId!==win?.webContents.id&&!autorises.has(x.hostname)&&/^https?:$/.test(x.protocol)&&(DANGER.test(d.url)||x.protocol==='http:'||/^[\d.]+$/.test(x.hostname)||x.hostname.includes('xn--'))){
      win.webContents.send('danger',{id:d.webContentsId,u:d.url});return cb({cancel:true})}
    // filtre adulte toujours actif sur les recherches Google
    if(page&&/^www\.google\./.test(x.hostname)&&x.pathname==='/search'&&x.searchParams.get('safe')!=='active'){x.searchParams.set('safe','active');return cb({redirectURL:x.href})}
    cb({})});
  s.on('will-download',(_,item,wc)=>{
    if(wc===win.webContents)return;
    const id=++nDl,dir=app.getPath('downloads'),nom=item.getFilename(),ext=path.extname(nom),base=path.basename(nom,ext);
    let dest=path.join(dir,nom);for(let i=1;require('fs').existsSync(dest)||[...fichiers.values()].includes(dest);i++)dest=path.join(dir,`${base} (${i})${ext}`);
    item.setSavePath(dest);fichiers.set(id,dest);
    const envoie=state=>win.webContents.send('dl',{id,state,name:path.basename(dest),url:item.getURL(),pct:item.getTotalBytes()?Math.round(item.getReceivedBytes()*100/item.getTotalBytes()):state==='completed'?100:0});
    envoie('progressing');item.on('updated',()=>envoie('progressing'));item.once('done',(e,state)=>envoie(state))});
}
app.on('session-created',prepare);
app.whenReady().then(()=>{
  require('electron').nativeTheme.themeSource='light';
  win=new BrowserWindow({width:1300,height:850,autoHideMenuBar:true,backgroundColor:'#ffffff',icon:__dirname+'/icon-512.png',
    webPreferences:{nodeIntegration:true,contextIsolation:false,webviewTag:true}});
  // La fenêtre principale ne charge que l'interface locale de Skill
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))win.webContents.send('open',url);return{action:'deny'}});
  win.loadFile('index.html');
  ipcMain.handle('autorise',(_,h)=>{autorises.add(h)});
  ipcMain.handle('montrer',(_,id)=>{const f=fichiers.get(id);if(f)shell.showItemInFolder(f)});
  ipcMain.handle('ouvrir',async(_,id)=>{const f=fichiers.get(id);if(!f)return;
    if(/\.(exe|msi|bat|cmd|ps1|vbs|scr|js|jar|com|reg|lnk|hta)$/i.test(f)){
      const r=await dialog.showMessageBox(win,{type:'warning',buttons:['Annuler','Ouvrir quand même'],defaultId:0,cancelId:0,message:'Ce fichier peut modifier ton ordinateur.',detail:path.basename(f)+"\n\nOuvre-le seulement si tu es sûr de sa provenance."});
      if(r.response!==1)return}
    shell.openPath(f)});
  ipcMain.handle('dossier',()=>shell.openPath(app.getPath('downloads')));
  ipcMain.handle('defaut',()=>shell.openExternal('ms-settings:defaultapps'));
  ipcMain.handle('cache',()=>session.fromPartition('persist:skill').clearCache());
  ipcMain.handle('shot',async()=>(await win.webContents.capturePage()).toDataURL());
  ipcMain.handle('wipe',()=>Promise.all(['persist:skill','prive'].map(p=>session.fromPartition(p).clearStorageData())));
});
app.on('web-contents-created',(_,c)=>{
  if(c.getType()!=='webview')return;
  habille(c);
  // fenêtres de connexion : vraie petite fenêtre ; liens : nouvel onglet Skill
  c.setWindowOpenHandler(({url,disposition})=>{
    if(disposition==='new-window'&&/^(https?:|about:blank)/.test(url))return{action:'allow',overrideBrowserWindowOptions:{autoHideMenuBar:true,width:520,height:700}};
    if(/^https?:/.test(url))win.webContents.send('open',url);return{action:'deny'}});
  // clic droit : télécharger, partager le lien, ouvrir dans un onglet
  c.on('context-menu',(_,p)=>{const menu=new Menu(),add=(label,click)=>menu.append(new MenuItem({label,click}));
    if(p.linkURL){add('Ouvrir le lien dans un nouvel onglet',()=>win.webContents.send('open',p.linkURL));add('Copier le lien',()=>clipboard.writeText(p.linkURL))}
    if(p.mediaType==='image'){add('Télécharger l\'image',()=>c.downloadURL(p.srcURL));add('Copier l\'image',()=>c.copyImageAt(p.x,p.y));add('Copier l\'adresse de l\'image',()=>clipboard.writeText(p.srcURL))}
    if(p.selectionText)add('Copier',()=>c.copy());
    if(p.isEditable)add('Coller',()=>c.paste());
    if(menu.items.length)menu.popup()});
});
app.on('window-all-closed',()=>app.quit());
