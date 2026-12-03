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

  await send('Emulation.setDeviceMetricsOverride',{width:1600,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'https://school-logistics-student-resource-m-beta.vercel.app'});
  await wait(5000);
  console.log(await evaluate('document.title'));
  console.log(await evaluate('JSON.stringify([...document.querySelectorAll("button")].map(b=>b.textContent))'));
  await evaluate('(() => {const b=[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="Dark"); if(b)b.click();})()');
  await wait(1500);
  const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:90,captureBeyondViewport:false});
  fs.writeFileSync(root+'/portfolio/dist/assets/school-logistics-preview.jpg',Buffer.from(shot.data,'base64'));
  await send('Browser.close');
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>{socket?.close();browser.kill();});
