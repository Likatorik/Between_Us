// Chrome gets only a synthetic sample via its fake capture device. No real mic access.
const {chromium} = require('playwright');
const {strict: assert} = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../../..');
const sample = path.join(root,'Voice samples/Nina - warm.wav');
const url = 'http://127.0.0.1:' + (process.env.BETWEEN_US_PORT || 8766) + '/';

(async () => {
  assert(fs.existsSync(sample),'Generate the Nina sample first with speech.py');
  const browser = await chromium.launch({
    channel:'chrome', headless:true, chromiumSandbox:true,
    args:['--mute-audio','--use-fake-device-for-media-stream','--disable-background-timer-throttling'],
  });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(15000);
    let audioPosts = 0;
    let chatPosts = 0;
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{
      if(!r.url().startsWith(url) && !r.url().startsWith('blob:')) errors.push('Unexpected resource');
      if(r.method()!=='POST') return;
      if(r.url()===url+'api/transcribe') audioPosts++;
      if(r.url()===url+'api/chat') chatPosts++;
    });
    const button = name => page.getByRole('button',{name,exact:true});
    const textbox = page.getByRole('textbox');
    await page.goto(url);
    await button("Let's talk").click();
    // Supply the browser with a real MediaStream backed by synthetic sound.
    await page.route('**/test-sample.wav',route=>route.fulfill({path:sample,contentType:'audio/wav'}));
    await page.evaluate(async()=>{
      const bytes = await (await fetch('/test-sample.wav')).arrayBuffer();
      navigator.mediaDevices.getUserMedia = async () => {
        const ctx = new AudioContext();
        const source = ctx.createBufferSource();
        source.buffer = await ctx.decodeAudioData(bytes.slice(0));
        const output = ctx.createMediaStreamDestination();
        source.connect(output);
        await ctx.resume();
        source.start(ctx.currentTime + .1);
        source.onended = () => source.disconnect();
        window.testTrack = output.stream.getAudioTracks()[0];
        return output.stream;
      };
    });
    await textbox.fill('My draft.');
    await button('Dictate message').click();
    await button('Stop recording').waitFor();
    assert(await button('Send message').isDisabled());
    assert.equal(await page.evaluate(()=>window.testTrack.readyState),'live');
    const dir = path.join(root,'.local/checks/refinements');
    fs.mkdirSync(dir,{recursive:true});
    await page.screenshot({path:path.join(dir,'mic.png')});
    await page.waitForTimeout(5600);
    const t=Date.now();
    await button('Stop recording').click();
    assert.equal(await page.evaluate(()=>window.testTrack.readyState),'ended');
    await button('Dictate message').waitFor();
    const draft = await textbox.inputValue();
    console.log('Editable draft',draft,'Stop to result (ms)',Date.now()-t);
    assert.match(draft,/^My draft\..*conversation.*stayed with you/i);
    assert.equal(audioPosts,1);
    assert.equal(chatPosts,0);
    await textbox.fill('My edited words.');
    await button('Dictate message').click();
    await button('Stop recording').waitFor();
    await button('New conversation').click();
    assert.equal(await page.evaluate(()=>window.testTrack.readyState),'ended');
    assert.equal(await textbox.inputValue(),'');
    assert.equal(audioPosts,1);
    await page.evaluate(()=>{
      navigator.mediaDevices.getUserMedia = async()=>{ throw new DOMException('Test denial','NotAllowedError'); };
    });
    await button('Dictate message').click();
    await page.getByText(/Microphone access denied/).waitFor();
    await textbox.fill('Typing still works.');
    assert(await button('Send message').isEnabled());
    assert.equal(chatPosts,0);
    assert.deepEqual(errors,[]);
    console.log('Track release, edit, no auto-send, reset, permission denial and typing passed');

    // Check the original clip with automatic speech and the replacement unavailable.
    await page.route('**/media/talking_v2.mp4',route=>route.fulfill({status:404}));
    await page.route('**/api/chat',route=>route.fulfill({json:{reply:'Fictional test.',reaction:'neutral'}}));
    await page.route('**/api/speech',route=>route.fulfill({path:sample,contentType:'audio/wav'}));
    await page.reload();
    await button("Let's talk").click();
    await textbox.fill('Test backup');
    await textbox.press('Enter');
    await page.waitForSelector('.portrait[data-state="talking"] video[src="/media/speaking.mp4"][data-show="true"]');
    assert(await button('Dictate message').isDisabled());
    await button('Stop speech').click();
    await page.waitForSelector('.portrait[data-state="rest"]');
    assert(await button('Dictate message').isEnabled());
    console.log('Original clip fallback and recording lockout passed');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
