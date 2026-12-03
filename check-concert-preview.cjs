const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = 'C:/Users/HP/OneDrive/Desktop/My Portfolio';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-qa-'));
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9341', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
(async () => {
  let tabs;
  for (let i=0;i<30;i++) { try { tabs = await (await fetch('http://127.0.0.1:9341/json')).json(); break; } catch { await wait(300); } }
  if (!tabs) throw Error('Browser debugging endpoint unavailable');
  socket = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let sequence = 0; const pending = new Map(); const errors = [];
  socket.onmessage = event => { const result=JSON.parse(event.data); if(result.id){const handlers=pending.get(result.id); pending.delete(result.id); if(result.error) handlers.reject(Error(result.error.message)); else handlers.resolve(result.result);} if(result.method==='Runtime.exceptionThrown') errors.push(result.params.exceptionDetails.text); };
  const send = (method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
  const evaluate = async expression => { const result = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(result.exceptionDetails)throw Error(result.exceptionDetails.text); return result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});


  for (const width of [1440,390,320]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:pathToFileURL(root+'/portfolio/dist/index.html').href});
    await wait(1000);
    await evaluate('document.querySelector("#projects").scrollIntoView({behavior:"instant"})');
    await wait(600);
    const result=await evaluate('(() => {const img=document.querySelector(".concert-preview img"); const card=img.closest(".repository-card"); return {loaded:img.complete&&img.naturalWidth===1900,overflow:document.documentElement.scrollWidth>innerWidth,ratio:img.clientWidth/img.clientHeight,links:card.querySelectorAll("a").length};})()');
    await evaluate('document.querySelector(".concert-preview").click()');
    const modal = await evaluate('(() => {const d=document.querySelector("#project-dialog"); const img=d.querySelector(".dialog-project-preview img"); return {open:d.open,visible:!img.parentElement.hidden,src:img.getAttribute("src"),overflow:d.scrollWidth>d.clientWidth};})()');
    if (!modal.open || !modal.visible || modal.overflow || !modal.src.includes('concert-booking')) throw Error('Concert modal failed');
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await wait(250);
    if (!await evaluate('!document.querySelector("#project-dialog").open && document.activeElement.matches(".concert-preview")')) throw Error('Escape/focus restoration failed');
    await evaluate('document.querySelector("[data-project=\"0\"]").click()');
    if (!await evaluate('document.querySelector(".dialog-project-preview").hidden')) throw Error('Stale screenshot');
    await evaluate('document.querySelector("#project-dialog").close()');
    console.log(width,JSON.stringify(result),JSON.stringify(modal));
    if(!result.loaded||result.overflow||Math.abs(result.ratio-16/9)>.03)throw Error('Preview layout failed');
    if(width===1440) {const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(root+'/concert-project-preview.png',Buffer.from(shot.data,'base64'));}
  }
  await send('Browser.close');
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>{socket?.close();browser.kill();});


