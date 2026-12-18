import AxeBuilder from '@axe-core/playwright';
import {test,expect} from '@playwright/test';
test('first-action notice, cancellation, real invisible Cap, all generators and sharing',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));let challenges=0;let redemption:{url:string;data:string}|undefined;
 page.on('request',r=>{if(r.url().endsWith('/redeem'))redemption={url:r.url(),data:r.postData()!};});
 page.on('request',r=>{if(r.url().endsWith('/challenge'))challenges++;});
 await page.goto('/');await expect(page.getByRole('heading',{name:'A little input. A different possibility.'})).toBeVisible();
 await page.getByRole('button',{name:'Stir the melon',exact:true}).first().click();await expect(page.getByRole('dialog')).not.toBeVisible();expect(challenges).toBe(0);
 await page.getByLabel('Your contribution').fill('A private watermelon thought');
 await page.getByRole('button',{name:'Stir the melon',exact:true}).last().click();await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();expect(challenges).toBe(0);await expect(page.getByLabel('Your contribution')).toHaveValue('A private watermelon thought');
 await page.getByRole('button',{name:'Stir the melon',exact:true}).last().click();await page.getByRole('button',{name:'I understand and continue'}).click();
 await expect(page.getByRole('heading',{name:'Your input, two possibilities.'})).toBeVisible({timeout:90000});
 expect(challenges).toBe(1);expect(redemption).toBeTruthy();
 const replay=await page.request.post(redemption!.url,{headers:{origin:'http://localhost:3000','Content-Type':'application/json'},data:redemption!.data});expect(replay.status()).toBe(403);
 await expect(page.locator('cap-widget')).toHaveCount(0);
 await page.getByRole('button',{name:'Pick a result',exact:true}).click();
 for(const [kind,label] of [['number','Pick my result'],['coin','Flip the coin'],['dice','Roll the dice'],['choice','Pick my result']]){
 await page.getByLabel('Choose your generator').selectOption(kind);
 if(kind==='dice')await page.getByLabel('Dice',{exact:true}).fill('3');
 if(kind==='choice')await page.getByLabel('Choices, one per line').fill('Watermelon\nCantaloupe\nHoneydew');
 await page.getByRole('button',{name:label,exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();
 await expect(page.locator('.result-label')).toHaveText('Your '+kind+' result',{timeout:90000});
 await expect(page.getByRole('button',{name:label,exact:true})).toBeEnabled();
 }
 expect(challenges).toBe(5);await page.getByRole('button',{name:'Share this result'}).click();
 const link=page.locator('.share-link a');await expect(link).toBeVisible();const url=await link.getAttribute('href');
 const receipt=await page.context().newPage();await receipt.goto(url!);await expect(receipt.locator('.receipt-result')).toHaveText(/Watermelon|Cantaloupe|Honeydew/);
 expect(errors).toEqual([]);
});
test('mobile layout and server rejection without acknowledgment or CAPTCHA',async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto('/');
 await expect(page.getByRole('dialog')).not.toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const response=await page.request.post('/api/draws',{headers:{origin:'http://localhost:3000'},data:{requestId:crypto.randomUUID(),capToken:'invalid',payload:{kind:'coin'}}});
 expect(response.status()).toBe(412);
 await page.getByRole('button',{name:'Pick my result'}).click();await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await page.screenshot({path:'/tmp/random-melon-mobile.png',fullPage:true});
});

test('accessible default screen and first-action dialog',async({page})=>{
 await page.goto('/');await expect(page.locator('.charts h3').first()).toBeVisible();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
 await page.getByRole('button',{name:'Pick my result'}).click();await expect(page.getByRole('dialog')).toBeVisible();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('independent browsers share contributions and live events',async({browser})=>{
 const first=await browser.newContext(),second=await browser.newContext();const a=await first.newPage(),b=await second.newPage();
 try{
 await Promise.all([a.goto('/?mode=contribution'),b.goto('/')]);
 await a.getByLabel('Your contribution').fill('Shared across strangers');await a.getByRole('button',{name:'Stir the melon',exact:true}).last().click();await a.getByRole('button',{name:'I understand and continue'}).click();
 await expect(a.getByRole('heading',{name:'Your input, two possibilities.'})).toBeVisible({timeout:90000});
 const history=await (await a.request.get('/api/history')).json();const contribution=history.find((x:any)=>x.action==='contribution').id;
 await expect(b.locator('.feed').first()).toContainText('Someone stirred the melon');
 await b.getByLabel('Choose your generator').selectOption('coin');await b.getByRole('button',{name:'Flip the coin'}).click();await b.getByRole('button',{name:'I understand and continue'}).click();
 await expect(b.locator('.result-label')).toHaveText('Your coin result',{timeout:90000});await expect(b.locator('.result-stage')).toContainText(contribution.slice(0,8));
 expect((await b.request.get('/api/requests/'+contribution)).status()).toBe(404);
 }finally{await first.close();await second.close();}
});
