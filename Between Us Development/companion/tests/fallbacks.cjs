// Failure injection stays in a fresh browser context. No real assets are modified.
const { chromium } = require('playwright');
const { strict: assert } = require('node:assert');
const url = `http://127.0.0.1:${process.env.BETWEEN_US_PORT || 8766}/`;

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,args:['--mute-audio']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/media/neutral.mp4',route=>route.fulfill({status:404}));
    await page.route('**/media/listening.mp4',route=>route.fulfill({contentType:'video/mp4',body:'invalid file'}));
    await page.route('**/api/speech',route=>route.fulfill({status:503,json:{error:'unavailable'}}));
    let count=0;
    await page.route('**/api/chat',async route=>{
      count++;
      await new Promise(resolve=>setTimeout(resolve,350));
      if(count===3) return route.fulfill({status:502,json:{error:'Retry the message.'}});
      return route.fulfill({json:{reply:'Fictional response '+count+'.', reaction:'neutral'}});
    });
    const send = async text => {
      await page.getByRole('textbox').fill(text);
      await page.getByRole('textbox').press('Enter');
    };
    const enter = () => page.getByRole('button',{name:"Let's talk"}).click();
    await page.goto(url);
    await enter();
    await page.waitForSelector('video[data-show="true"][src="/media/idle.mp4"]');
    await send('This is a test.');
    await page.waitForSelector('.portrait[data-state="listening"] video[data-show="true"][src="/media/idle.mp4"]');
    await page.getByText('Voice unavailable.',{exact:false}).waitFor();
    await page.getByText('Fictional response 1.').waitFor();
    await page.getByRole('button',{name:'Voice',exact:true}).click();
    await send('Can we continue in text?');
    await page.getByText('Fictional response 2.').waitFor();
    await send('Try again');
    await page.getByRole('button',{name:'Edit and retry'}).click();
    assert.equal(await page.getByRole('textbox').inputValue(),'Try again');
    await send('Drop this reply.');
    await page.getByRole('button',{name:'New conversation'}).click();
    await page.waitForTimeout(600);
    assert.equal(await page.locator('.message').count(),0);
    console.log('Missing neutral, corrupt listening, speech failure, text continuation, retry and reset passed');
    await page.route('**/media/*.mp4',route=>route.fulfill({status:404}));
    await page.reload();
    await enter();
    await page.waitForFunction(()=>document.querySelector('.still[data-show="true"] img')?.naturalWidth>0);
    assert.equal(await page.locator('video[data-show="true"]').count(),0);
    console.log('All clips unavailable, still portrait decoded');
    const res = await page.request.get(url+'media/neutral.mp4',{headers:{Range:'bytes=0-1'}});
    assert.equal(res.status(),206);
    assert.equal((await res.body()).length,2);
    assert.equal((await page.request.get(url+'media/unknown.mp4')).status(),404);
    assert.equal((await page.request.post(url+'api/chat',{data:{message:'hello'}})).status(),403);
    assert.equal((await page.request.post(url+'api/speech',{headers:{Origin:url.slice(0,-1)},data:{text:'reaction: happy'}})).status(),400);
    assert.deepEqual(errors,[]);
    console.log('Actual byte ranges, missing media, origin and speech validation passed');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
