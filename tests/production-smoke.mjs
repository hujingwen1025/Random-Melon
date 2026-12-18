import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const origin=process.env.SMOKE_ORIGIN??'http://localhost:3002';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{const page=await browser.newPage();await page.goto(origin);assert.equal((await page.request.get(origin+'/api/health')).status(),200);
const submission=page.waitForResponse(r=>r.url().endsWith('/api/draws')&&r.request().method()==='POST');
await page.getByRole('button',{name:'Pick my result'}).click();await page.getByRole('button',{name:'I understand and continue'}).click();assert.equal((await submission).status(),202);
await page.getByRole('alert').filter({hasText:'Fresh randomness is unavailable'}).waitFor({timeout:60000});
const history=await(await page.request.get(origin+'/api/history')).json();assert.equal(history[0].status,'failed');assert.equal(history[0].result,null);
console.log('PASS production Docker health, real invisible Cap, missing-key failure without a fabricated result');}finally{await browser.close();}
