import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('activity hides results and dice render as accessible faces on mobile',async({page})=>{
 await page.setViewportSize({width:375,height:812});
 const jobs=[{id:'six',action:'draw',status:'complete',payload:{kind:'dice',sides:6},result:{value:12,rolls:[1,5,6]}},{id:'twenty',action:'draw',status:'complete',payload:{kind:'dice',sides:20},result:{value:17,rolls:[17]}}];
 await page.route('**/api/disclaimer',r=>r.fulfill({json:{version:'test',acknowledged:true}}));
 await page.route('**/api/history',r=>r.fulfill({json:jobs}));
 await page.route('**/api/stats',r=>r.fulfill({json:{coin:{Heads:0,Tails:0},number:Array(10).fill(0),dice:Array(6).fill(0)}}));
 await page.route('**/api/events',r=>r.fulfill({contentType:'text/event-stream',body:'id: 1\ndata: '+JSON.stringify({id:1,created_at:'2026-12-18T00:00:00Z',data:{action:'draw',kind:'dice',value:98765,rolls:[6,6]}})+'\n\n'}));
 await page.goto('/');await expect(page.locator('.feed').first()).toContainText('Someone rolled dice');await expect(page.locator('.feed').first()).not.toContainText('98765');
 await page.locator('.history-button').first().click();
 await expect(page.locator('.result-stage .die-face')).toHaveCount(3);await expect(page.locator('.result-stage circle')).toHaveCount(12);await expect(page.locator('.result-stage .big-result')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
 await page.screenshot({path:'test-results/dice-mobile.png',fullPage:true});
 await page.locator('.history-button').nth(1).click();await expect(page.locator('.result-stage .die-face')).toHaveCount(1);await expect(page.locator('.result-stage .die-number')).toHaveText('17');
});
