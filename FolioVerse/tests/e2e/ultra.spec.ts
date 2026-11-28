import { randomUUID } from 'node:crypto';
import { expect, test } from '../support/app';
import { API, originHeaders, project, publish, session, state, update, upload, ochreWebp } from '../support/api';
import { defaultPresentation } from '../../src/shared/schema';

test('Ultra onboarding persists the chosen theme and all five public themes preserve order, privacy and responsive layouts', async ({ app, page, browser }) => {
  test.setTimeout(180_000);
  await page.goto('/create');
  await expect(page.getByRole('button', { name: 'Create private portfolio' })).toBeEnabled();
  await expect(page.locator('.fv-template-picker .fv-template-card')).toHaveCount(7);
  await page.getByRole('textbox', { name: 'Display name' }).fill('Ultra Fictional');
  await page.getByRole('combobox', { name: 'Professional role' }).fill('Data Analyst');
  await page.getByRole('button', { name: /Analyst Data, research, operations/ }).click();
  await page.getByRole('textbox', { name: 'Portfolio URL' }).fill('ultra-design-test');
  await page.getByRole('button', { name: 'Create private portfolio' }).click();
  await expect.poll(async () => (await page.request.get(API+'/owner/session')).status()).toBe(200);
  const initial = await state(page.request);
  expect(initial.content.presentation?.theme).toBe('analyst');
  // Do not capture recovery credentials in test output.
  const { csrfToken } = await session(page.request);
  const cover = await upload(page.request, app.origin, csrfToken);
  const second = await upload(page.request, app.origin, csrfToken, ochreWebp);
  const lead = { ...project(cover.id), title: 'First in saved order', slug: 'first-in-order', featured: false };
  lead.images.push({assetId:second.id, alt:'Second project sample'});
  const featured = { ...project(), title: 'Featured but second', slug: 'featured-second', featured: true };
  const visitor = await browser.newContext({baseURL:app.origin});
  try {
    const publicPage = await visitor.newPage();
    const url='/u/ultra-design-test';
    expect((await visitor.request.get(url)).status()).toBe(404);
    for (const theme of ['executive','developer','creative','analyst','career'] as const) {
      const current=await state(page.request);
      const content={...current.content, presentation:{...defaultPresentation,theme}, projects:[lead,featured],
        contact:{email:'private@example.test',showEmail:false,links:[]},
        capabilities:[{id:randomUUID(),label:'Data tools',skills:['SQL','Python']}]};
      expect((await update(page.request,app.origin,csrfToken,content,current.draftRevision)).status()).toBe(200);
      expect((await publish(page.request,app.origin,csrfToken,await state(page.request))).status()).toBe(200);
      await publicPage.goto(url);
      await expect(publicPage.locator('.ultra-shell')).toHaveAttribute('data-ultra-theme',theme);
      await expect(publicPage.locator('.ultra-project-card h3')).toHaveText([lead.title,featured.title]);
      await expect(publicPage.locator('#ultra-contact')).toHaveCount(0);
      await expect(publicPage.getByText('private@example.test',{exact:true})).toHaveCount(0);
      await expect(publicPage.locator('.ultra-portrait')).toHaveCount(0);
      for(const width of [320,390,768,1440]){
        await publicPage.setViewportSize({width,height:900});
        await expect.poll(()=>publicPage.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
      await publicPage.getByRole('link',{name:'Read case study: First in saved order',exact:true}).click();
      await expect(publicPage.locator('.ultra-case')).toHaveAttribute('data-ultra-theme',theme);
      await expect(publicPage.getByRole('heading',{level:1})).toHaveText(lead.title);
      if(theme==='analyst'){
        await publicPage.getByRole('link',{name:'Open full-size project cover'}).click();
        const gallery=publicPage.getByRole('dialog',{name:'Full-screen project image'});
        await expect(gallery).toBeVisible();
        await gallery.getByRole('button',{name:'Next'}).click();
        await expect(gallery.getByRole('img')).toHaveAttribute('alt','Second project sample');
        await gallery.getByRole('button',{name:'Zoom'}).click();
        await expect(gallery).toHaveAttribute('data-zoom','true');
        await publicPage.keyboard.press('Escape');
        await expect(gallery).not.toBeVisible();
      }
    }
  } finally { await visitor.close(); }
});

test('Ultra Studio suggestions, tags, undo redo and preview controls persist without replacing content', async ({app,page})=>{
  const created=await page.request.post(API+'/portfolios',{headers:originHeaders(app.origin),data:{name:'Ultra Editor',role:'Developer',slug:'ultra-editor-test',theme:'developer'}});
  expect(created.status()).toBe(201);
  const {csrfToken}=await session(page.request);
  const initial=await state(page.request);
  const draft={...initial.content,projects:[{...project(),technologies:[]}],capabilities:[{id:randomUUID(),label:'Technical skills',skills:[]}]};
  expect((await update(page.request,app.origin,csrfToken,draft,initial.draftRevision)).status()).toBe(200);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/studio');
  const nav=page.getByRole('navigation',{name:'Edit portfolio'});
  await expect(nav).toBeVisible();
  await nav.getByRole('button',{name:'Projects',exact:true}).click();
  const tech=page.getByRole('textbox',{name:'Technologies',exact:true});
  await tech.fill('React');
  await page.getByRole('button',{name:'React',exact:true}).click();
  await tech.fill('Custom SDK');
  await tech.press('Enter');
  await expect(page.locator('.fv-tag-chip')).toHaveText(['React×','Custom SDK×']);
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(page.locator('.fv-tag-chip')).toHaveCount(1);
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(page.locator('.fv-tag-chip')).toHaveCount(2);
  await expect.poll(async()=> (await state(page.request)).content.projects[0].technologies).toEqual(['React','Custom SDK']);
  await page.getByRole('button',{name:'Remove Custom SDK',exact:true}).click();
  await expect.poll(async()=> (await state(page.request)).content.projects[0].technologies).toEqual(['React']);
  await nav.getByRole('button',{name:'Layout',exact:true}).click();
  await page.getByRole('combobox',{name:'Portfolio theme',exact:true}).selectOption('executive');
  await expect.poll(async()=> (await state(page.request)).content.presentation?.theme).toBe('executive');
  await page.getByRole('button',{name:'Preview',exact:true}).click();
  await page.getByRole('button',{name:'Mobile',exact:true}).click();
  await expect(page.locator('.fv-preview-view')).toHaveAttribute('data-device','mobile');
  await expect(page.locator('.fv-preview-view .ultra-shell')).toHaveAttribute('data-ultra-theme','executive');
  await page.getByRole('button',{name:'Tablet',exact:true}).click();
  await expect(page.locator('.fv-preview-view')).toHaveAttribute('data-device','tablet');
  await page.reload();
  await expect.poll(async()=> (await state(page.request)).content.projects[0].technologies).toEqual(['React']);
  await expect(page.locator('.fv-preview-view .ultra-shell')).toHaveAttribute('data-ultra-theme','executive');
});
