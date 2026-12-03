const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = 'C:/Users/HP/OneDrive/Desktop/My Portfolio';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-qa-'));
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9337', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
(async () => {
  let tabs;
  for (let i=0;i<30;i++) { try { tabs = await (await fetch('http://127.0.0.1:9337/json')).json(); break; } catch { await wait(300); } }
  if (!tabs) throw Error('Browser debugging endpoint unavailable');
  socket = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let sequence = 0; const pending = new Map(); const errors = [];
  socket.onmessage = event => { const result=JSON.parse(event.data); if(result.id){const handlers=pending.get(result.id); pending.delete(result.id); if(result.error) handlers.reject(Error(result.error.message)); else handlers.resolve(result.result);} if(result.method==='Runtime.exceptionThrown') errors.push(result.params.exceptionDetails.text); };
  const send = (method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
  const evaluate = async expression => { const result = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(result.exceptionDetails)throw Error(result.exceptionDetails.text); return result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  for (const [name,width,height] of (process.argv.includes('--motion-only') ? [] : [['desktop',1440,1000],['tablet',768,1024],['mobile',390,844],['small',320,800]])) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:pathToFileURL(root+'/portfolio/dist/index.html').href});
    await wait(900);
    await evaluate('document.fonts.ready.then(() => true)');
    const layout = await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,bodyFont:getComputedStyle(document.querySelector('.hero-description')).fontSize,formFont:getComputedStyle(document.querySelector('input')).fontSize,photoLoaded:document.querySelector('.profile-photo').naturalWidth>0,overflow:[...document.querySelectorAll('main *')].filter(e=>{let r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+2&&!e.closest('.hero-art')}).map(e=>e.className).slice(0,10)})`);
    console.log(name,JSON.stringify(layout));
    if(layout.scrollWidth>width||layout.overflow.length||!layout.photoLoaded)throw Error('Layout check failed at '+name);
    if(name==='desktop'||name==='mobile') { const shot = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(root+'/portfolio-'+name+'.png',Buffer.from(shot.data,'base64')); }
    const interaction = await evaluate(`(() => {const mobile=getComputedStyle(document.querySelector('.menu-toggle')).display!=='none';if(mobile){document.querySelector('.menu-toggle').click();if(document.querySelector('.menu-toggle').getAttribute('aria-expanded')!=='true')return 'menu failed';document.querySelector('nav a[href="#journey"]').click();if(document.querySelector('.menu-toggle').getAttribute('aria-expanded')!=='false')return 'close failed';}document.querySelector('[data-project="0"]').click();if(!document.querySelector('dialog').open)return 'dialog failed';document.querySelector('.dialog-close').click();if(document.querySelector('dialog').open)return 'dialog close failed';if(document.querySelector('form').checkValidity())return 'empty form accepted';return 'passed';})()`);
    const idCheck = await evaluate(`(() => {
      const b = document.querySelector('.id-flip');
      const front = document.querySelector('.id-front');
      const back = document.querySelector('.id-back');
      b.click();
      if (b.getAttribute('aria-pressed') !== 'true' || !front.inert || back.inert || !document.querySelector('.id-rotator').classList.contains('is-flipped')) return false;
      const r = back.getBoundingClientRect();
      if (back.scrollWidth > back.clientWidth + 1 || r.left < 0 || r.right > innerWidth) return false;
      b.click();
      return !front.inert && back.inert && b.getAttribute('aria-pressed') === 'false';
    })()`);
    if (!idCheck) throw Error('ID flip or back layout failed at '+name);
    console.log(name+' ID flip, accessibility, and back layout: passed');
    console.log(name+' interactions: '+interaction); if(interaction!=='passed')throw Error(interaction);
    const projects = await evaluate(`(() => {
      const visible = () => [...document.querySelectorAll('.repository-card')].filter(c => !c.hidden).length;
      for (const [filter, count] of [['web',2],['mobile',1],['all',3]]) {
        document.querySelector('[data-filter="'+filter+'"]').click();
        if (visible() !== count || !document.querySelector('#project-count').textContent.startsWith(String(count))) return 'filter failed: '+filter;
      }
      for (const button of document.querySelectorAll('[data-project]')) {
        button.focus(); button.click();
        const dialog = document.querySelector('#project-dialog');
        const card = button.closest('.repository-card');
        if (!dialog.open || dialog.querySelector('h2').textContent !== card.querySelector('h3').textContent) return 'project details mismatch';
        if (dialog.querySelector('#dialog-repository').href !== card.querySelector('a[href^="https://github.com/"]').href) return 'repository mismatch';
        if (dialog.scrollWidth > dialog.clientWidth+1) return 'dialog overflow';
        const hasDemo = !!card.querySelector('.project-demo');
        if (dialog.querySelector('#dialog-demo').hidden === hasDemo) return 'preview visibility mismatch';
        dialog.querySelector('.dialog-close').click();
      }
      return 'passed';
    })()`);
    console.log(name+' all project dialogs and filters: '+projects);
    if(projects!=='passed') throw Error(projects);
    await evaluate(`document.querySelector('.profile-trigger').focus()`);
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    const profile = await evaluate(`(() => {const d=document.querySelector('#profile-dialog');return {open:d.open,focused:d.contains(document.activeElement),fits:d.scrollWidth<=d.clientWidth+1,image:d.querySelector('img').naturalWidth>0,links:[...d.querySelectorAll('a')].every(a=>/^(https:|mailto:)/.test(a.href))};})()`);
    if(!profile.open||!profile.focused||!profile.fits||!profile.image||!profile.links)throw Error('Profile preview failed: '+JSON.stringify(profile)+' '+JSON.stringify(errors));
    if(name==='desktop'||name==='mobile'){const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(root+'/profile-'+name+'.png',Buffer.from(shot.data,'base64'));}
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    if(!await evaluate(`!document.querySelector('#profile-dialog').open && document.activeElement===document.querySelector('.profile-trigger')`))throw Error('Profile Escape/focus restoration failed');
    await evaluate(`document.querySelector('.profile-trigger').click();document.querySelector('.profile-close').click()`);
    if(await evaluate(`document.querySelector('#profile-dialog').open`))throw Error('Profile close button failed');
    const sky = await evaluate(`({stars:document.querySelectorAll('.particle').length,background:getComputedStyle(document.body).backgroundColor,reduced:getComputedStyle(document.querySelector('.particle')).animationName})`);
    if(sky.stars!==96 || sky.background!=='rgb(8, 13, 28)' || sky.reduced!=='none')throw Error('Starfield reduced-motion or palette check failed: '+JSON.stringify(sky));
    console.log(name+' profile, palette, and static reduced-motion starfield: passed');
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await send('Page.navigate',{url:pathToFileURL(root+'/portfolio/dist/index.html').href});
  await wait(1100);
  await evaluate(`document.fonts.ready.then(() => { window.scrollTo({top:0, behavior:'instant'}); return true; })`);
  await wait(300);
  const running = await evaluate(`({paused:document.body.classList.contains('motion-paused'),particles:document.querySelectorAll('.particle').length,badge:getComputedStyle(document.querySelector('.student-id-float')).animationPlayState,footer:!!document.querySelector('footer .motion-toggle')})`);
  if(running.paused || running.particles!==96 || running.badge!=='running' || !running.footer)throw Error('Normal motion setup failed: '+JSON.stringify(running));
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:700,y:400});
  await wait(200);
  if(!await evaluate(`document.querySelector('.hero').classList.contains('pointer-active')`))throw Error('Cursor light did not activate');
  await evaluate(`document.querySelector('.motion-toggle').click()`);
  const pause = await evaluate(`({paused:document.body.classList.contains('motion-paused'),stars:getComputedStyle(document.querySelector('.particle')).animationPlayState,badge:getComputedStyle(document.querySelector('.student-id-float')).animationPlayState,allVisible:[...document.querySelectorAll('.reveal')].every(s=>getComputedStyle(s).opacity==='1'),light:document.querySelector('.hero').classList.contains('pointer-active')})`);
  if(pause.stars!=='paused' || !pause.paused || pause.badge!=='paused' || !pause.allVisible || pause.light)throw Error('Pause behavior failed');
  await send('Page.reload'); await wait(700);
  if(!await evaluate(`document.body.classList.contains('motion-paused') && document.querySelector('.motion-toggle').textContent.includes('Resume')`))throw Error('Pause preference was not restored');
  await evaluate(`document.querySelector('.motion-toggle').click();document.querySelector('#contact').scrollIntoView({behavior:'instant'})`);
  await wait(200);
  if(!await evaluate(`document.querySelector('.hero').classList.contains('is-offscreen') && getComputedStyle(document.querySelector('.student-id-float')).animationPlayState==='paused'`))throw Error('Off-screen motion did not pause');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  for (let i=0;i<30;i++) {
    if(await evaluate("document.querySelector('.motion-toggle').disabled")) break;
    await wait(100);
  }
  const reducedState = await evaluate(`({disabled:document.querySelector('.motion-toggle').disabled,paused:document.body.classList.contains('motion-paused'),animation:getComputedStyle(document.querySelector('.student-id-float')).animationName,matches:matchMedia('(prefers-reduced-motion: reduce)').matches})`);
  if(!reducedState.disabled || !reducedState.paused || reducedState.animation!=='none')throw Error('Reduced motion preference failed: '+JSON.stringify(reducedState)+' Errors: '+JSON.stringify(errors));
  console.log('Motion checks passed: cursor light, pause/resume, persistence, visible content, off-screen pause, and live reduced-motion changes.');
  if(errors.length)throw Error(errors.join(', '));
  console.log('Responsive layout, navigation, dialog, form validation, image loading, and runtime checks passed.');
  await send('Browser.close');
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>{socket?.close();browser.kill();});
