import {test,expect} from '@playwright/test';
async function init(page:import('@playwright/test').Page){await page.goto('/');await expect(page.getByTestId('candidate-consequence')).toBeVisible();}
test('中英文联想、一键收录、重复点击、刷新与重新打开',async({page,context})=>{
 await init(page);const search=page.getByRole('textbox',{name:'搜索英文或中文'});
 await search.fill('con');await expect(page.getByTestId('candidate-consistent')).toBeVisible();
 await page.getByRole('button',{name:'收录 consequence',exact:true}).click();await expect(page.getByRole('button',{name:'已收录 consequence',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'已收录 consequence',exact:true}).click();await search.fill('显著的');await expect(page.getByTestId('candidate-significant')).toBeVisible();await expect(page.getByTestId('candidate-remarkable')).toBeVisible();
 await search.fill('影响');await expect(page.getByTestId('candidate-affect')).toBeVisible();await expect(page.getByTestId('candidate-influence')).toBeVisible();await expect(page.getByTestId('candidate-impact')).toBeVisible();
 await page.reload();await expect(page.getByRole('button',{name:'已收录 consequence',exact:true})).toBeVisible();
 const reopened=await context.newPage();await reopened.goto('/');await expect(reopened.getByRole('button',{name:'已收录 consequence',exact:true})).toBeVisible();await reopened.getByRole('button',{name:'词库',exact:true}).click();await expect(reopened.locator('.library-row').filter({hasText:'consequence'})).toBeVisible();await expect(reopened.locator('.library-row')).toHaveCount(1);
});
test('模拟中文输入法组合事件、撤销及移动布局',async({page})=>{
 await init(page);const search=page.getByRole('textbox',{name:'搜索英文或中文'});await search.focus();await search.dispatchEvent('compositionstart');await search.fill('ying');await search.fill('影响');await search.dispatchEvent('compositionend',{data:'影响'});await expect(page.getByTestId('candidate-affect')).toBeVisible();await expect(search).toHaveValue('影响');
 await page.getByRole('button',{name:'收录 affect',exact:true}).click();await expect(search).toBeFocused();await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByRole('button',{name:'收录 affect',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/mobile-home.png',fullPage:true});
});
