import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const source=JSON.parse(await readFile('src/data/source.json','utf8'));
const origin=process.env.FLOW_PREVIEW||'http://127.0.0.1:4330';
const browser=await chromium.launch({headless:true,executablePath:process.env.FLOW_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const context=await browser.newContext({locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1440,height:1000}});
const page=await context.newPage(),errors=[],failures=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)failures.push([r.status(),r.url()])});
await mkdir('.verification',{recursive:true});
const routes=['',...source.pages.map(p=>'read/'+p.slug+'/')];
const widths=[320,390,768,1440];
const captureNames={'':'home','read/workflow/':'reader','read/user-guide/':'guide','read/overview/':'overview','read/introduction/':'introduction','read/adapters/':'adapters','read/owner-commands/':'example','read/contributing/':'maintenance','read/acceptance/':'integration','read/automation/':'automation'};
const openMenu=async()=>{if(!await page.locator('.chapter-menu').evaluate(el=>el.open))await page.locator('.chapter-menu summary').click();};
try{
  for(const width of widths){
    await page.setViewportSize({width,height:width<500?844:1000});
    for(const route of routes){
      await page.goto(origin+'/flow/'+route,{waitUntil:'networkidle'});
      assert.equal(await page.locator('main h1').count(),1,route);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow: '+width+' '+route);
      if(route){
        assert.equal(await page.locator('[aria-current="page"]').count(),1,route);
        assert((await page.locator('.source-note').innerText()).includes(source.commit.slice(0,8)));
      }
      if((width===390||width===1440)&&Object.hasOwn(captureNames,route)){
        const name=captureNames[route];
        await page.screenshot({path:'.verification/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
        await page.screenshot({path:'.verification/'+name+'-viewport-'+width+'.png',animations:'disabled'});
        if(!route)await page.locator('#delivery').screenshot({path:'.verification/delivery-'+width+'.png',style:'header,.skip{visibility:hidden!important}'});
      }
    }
  }
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:844});await page.goto(origin+'/flow/');
    assert.equal(await page.locator('.site-counter strong').allTextContents().then(v=>v.join('')), '');
    assert(!await page.locator('#busuanzi_container_site_pv').isVisible());
    await page.locator('footer').screenshot({path:'.verification/footer-'+width+'.png'});
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({width, height: 880});
    await page.goto(origin+'/flow/');
    assert(await page.locator('.assembly img').evaluate(async img => {
      await img.decode();
      return img.naturalWidth > 0;
    }));
    await page.getByRole('link',{name:'查看工作流程'}).click();
    const tabs = page.getByRole('tab');
    assert.equal(await tabs.count(), 5);
    for (let i = 0; i < 5; i++) {
      await tabs.nth(i).click();
      assert.equal(await tabs.nth(i).getAttribute('aria-selected'), 'true');
      const panel = page.getByRole('tabpanel');
      assert.equal(await panel.count(), 1);
      assert.equal(await panel.getAttribute('id'), await tabs.nth(i).getAttribute('aria-controls'));
    }
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    assert((await page.getByRole('tabpanel').innerText()).includes('Issue #42'));
    await page.getByRole('button',{name:'下一步'}).click();
    assert((await page.getByRole('tabpanel').innerText()).includes('Director'));
    await page.getByRole('button',{name:'上一步'}).click();
    assert((await page.getByRole('tabpanel').innerText()).includes('Issue #42'));
    for (const [name, mode] of [['定时启动','scheduled'],['手动发起','manual']]) {
      await page.getByRole('button',{name}).click();
      assert.equal(await page.locator('article:visible').count(), 2);
      assert.equal(await page.locator('article[data-start="'+mode+'"]:visible').count(), 2);
    }
    await page.locator('.faqs summary').first().click();
    assert(await page.locator('.faqs details[open] a').isVisible());
    if (width === 390) {
      await page.getByRole('button',{name:'主菜单'}).click();
      await page.getByRole('navigation',{name:'主导航'}).getByText('交付方式').click();
      assert(!await page.locator('#navigation').isVisible());
      assert(page.url().endsWith('#delivery'));
    }
    const dialog = page.getByRole('dialog');
    await page.getByRole('button',{name:'搜索手册'}).click();
    const input = dialog.getByRole('searchbox');
    await input.fill('zz-no-such-keyword');
    await dialog.getByText(/没有匹配/).waitFor();
    await input.fill('怎样看懂通知');
    await dialog.locator('.results a').first().waitFor();
    await page.screenshot({path:'.verification/search-'+width+'.png'});
    await input.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForURL(url => url.pathname === '/flow/read/receipts/');
    assert.equal(decodeURIComponent(new URL(page.url()).hash), '#怎样看懂通知');
    assert(page.url().includes('/flow/read/receipts/'));
    await page.keyboard.press('Control+k');
    await dialog.waitFor();
    await input.press('Escape');
    assert(!await dialog.isVisible());
    if (width === 390) {
      await page.locator('.toc summary').click();
      await page.locator('.toc a').last().click();
      assert(!await page.locator('.toc details').evaluate(el=>el.open));
    }
    const next = page.locator('.pager [rel=next]');
    const nextPath = await next.getAttribute('href');
    await next.click();
    assert.equal(new URL(page.url()).pathname, nextPath);
    await page.locator('.pager [rel=prev]').click();
    assert(page.url().endsWith('/flow/read/receipts/'));
  }
  // Exercise the production hostname locally; never contact the real counter.
  const counterContext=await browser.newContext({viewport:{width:390,height:844}});
  let counterRequests=0;
  await counterContext.route('https://www.bluexiii.com/**',async route=>{
    const u=new URL(route.request().url());const response=await fetch(origin+u.pathname);
    await route.fulfill({status:response.status,headers:{'content-type':response.headers.get('content-type')||'text/html'},body:Buffer.from(await response.arrayBuffer())});
  });
  await counterContext.route('https://busuanzi.ibruce.info/**',async route=>{counterRequests++;await route.abort();});
  const counterPage=await counterContext.newPage();await counterPage.goto('https://www.bluexiii.com/flow/',{waitUntil:'networkidle'});
  assert.equal(counterRequests,1);assert(!await counterPage.locator('#busuanzi_container_site_pv').isVisible());
  assert(await counterPage.getByRole('link',{name:'鲁ICP备18050487号-1'}).isVisible());
  assert(await counterPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await counterPage.locator('footer').screenshot({path:'.verification/footer-counter-unavailable-390.png'});
  // Fixture values validate layout only; these are not real visitor counts.
  await counterPage.evaluate(()=>{for(const kind of ['uv','pv']){document.getElementById('busuanzi_value_site_'+kind).textContent='123456789012';document.getElementById('busuanzi_container_site_'+kind).style.display='inline';}});
  assert(await counterPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await counterPage.locator('footer').screenshot({path:'.verification/footer-counter-fixture-390.png'});
  await counterPage.setViewportSize({width:1440,height:1000});
  await counterPage.locator('footer').screenshot({path:'.verification/footer-counter-fixture-1440.png'});
  await counterContext.close();

  await page.setViewportSize({width:1440,height:1000});
  await page.goto(origin+'/flow/');
  await page.getByRole('link',{name:/^从这里开始阅读/}).click();
  assert(page.url().endsWith('/flow/read/overview/'));
  await page.getByRole('navigation',{name:'入门阅读'}).getByRole('link',{name:'流程总览',exact:false}).click();
  assert(page.url().endsWith('/flow/read/workflow/'));
  await page.locator('.toc a[href="#director需要介入几次"]').click();
  assert.equal(decodeURIComponent(new URL(page.url()).hash),'#director需要介入几次');
  const bqSides = await page.locator('.prose blockquote').first().evaluate(el => {
    const s = getComputedStyle(el);
    return { l: s.borderLeftWidth, r: s.borderRightWidth };
  });
  assert.equal(bqSides.l, bqSides.r, '引用块两侧边框一致，不使用单侧强调条');
  const tocSides = await page.locator('.toc nav a').first().evaluate(el => {
    const s = getComputedStyle(el);
    return { l: s.borderLeftWidth, r: s.borderRightWidth };
  });
  assert.equal(tocSides.l, tocSides.r, '本页目录不使用单侧强调条');
  await page.goto(origin+'/flow/read/acceptance/');
  assert(await page.locator('.copy-code').count() >= 1, '接入页代码块应提供复制按钮');
  await page.locator('.copy-code').first().click();
  await page.locator('.copy-code[data-copied="true"]').first().waitFor();
  await page.goto(origin+'/flow/');
  await page.locator('#copy-flow-cmd').click();
  await page.locator('#copy-flow-cmd[data-copied="true"]').waitFor();
  await page.goto(origin+'/flow/read/workflow/');
  await page.getByRole('button',{name:'切换明暗主题'}).click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.screenshot({path:'.verification/reader-dark-1440.png',fullPage:true});
  await page.goto(origin+'/flow/');await page.screenshot({path:'.verification/home-dark-1440.png',fullPage:true});
  await page.locator('#delivery').screenshot({path:'.verification/delivery-dark-1440.png',style:'header,.skip{visibility:hidden!important}'});

  await page.setViewportSize({width:390,height:844});
  await page.goto(origin+'/flow/read/workflow/');
  assert(!await page.locator('.chapter-menu').evaluate(el=>el.open),'Mobile directory starts collapsed');
  await openMenu();
  await page.screenshot({path:'.verification/navigation-390.png',fullPage:true});
  await page.getByRole('navigation',{name:'接入与运行细节'}).getByRole('link',{name:'两种交付',exact:false}).click();
  assert(page.url().endsWith('/flow/read/delivery/'));
  assert((await page.locator('[aria-current="page"]').textContent()).includes('两种交付'));
  await openMenu();
  await page.getByRole('navigation',{name:'接入与运行细节'}).getByRole('link',{name:'原生自动化',exact:false}).click();
  assert(page.url().endsWith('/flow/read/automation/'));
  await openMenu();
  await page.getByRole('navigation',{name:'入门阅读'}).getByRole('link',{name:'群里反馈',exact:false}).click();
  assert(page.url().endsWith('/flow/read/user-guide/'));
  assert((await page.locator('article').textContent()).includes('用户提供已知事实就足够'));
  const sourceDetails=page.locator('.source-note details');
  assert(!await sourceDetails.evaluate(el=>el.open),'Source details start collapsed');
  await sourceDetails.locator('summary').click();
  assert(await sourceDetails.getByRole('link',{name:'查看来源记录'}).isVisible());
  // Verify system dark preference is respected on first visit without localStorage.
  const darkCtx = await browser.newContext({ locale: 'zh-CN', colorScheme: 'dark', viewport: { width: 1440, height: 1000 } });
  const darkPage = await darkCtx.newPage();
  await darkPage.goto(origin + '/flow/', { waitUntil: 'networkidle' });
  assert.equal(await darkPage.locator('html').getAttribute('data-theme'), 'dark');
  await darkCtx.close();

  await page.emulateMedia({media:'print'});
  assert(!await page.locator('header').isVisible());
  assert(await page.locator('article').isVisible());
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  const report={result:'passed',sourceCommit:source.commit,routes:routes.length,widths,combinations:routes.length*widths.length,checks:['one h1 and no horizontal overflow at every route/viewport','handbook navigation and active chapter','mobile directory collapse and expansion','desktop Director involvement anchor','theme switch and persistence','interactive workflow and delivery choices','keyboard search and section deep links','mobile navigation, FAQ and adjacent chapters','source disclosure expansion','print reading mode','counter blocked and long-number fixture','no page errors or failed HTTP responses'],errors,failures};
  await writeFile('.verification/browser-result.json',JSON.stringify(report,null,2));console.log(report);
}finally{await browser.close()}
