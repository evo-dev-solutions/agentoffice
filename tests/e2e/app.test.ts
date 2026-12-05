import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import type { Server } from 'node:http';
import { launch, openPage, startServer } from './harness';

let browser: Browser;
let server: Server;
let base: string;

before(async () => {
  ({ server, url: base } = await startServer());
  browser = await launch();
});
after(async () => {
  await browser.close();
  server.close();
});

type Hook = { __agentoffice: { sim: { done: boolean; state: { phase: string; now: number } }; setSpeed(n: number): void } };
const phase = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as Hook).__agentoffice.sim.state.phase);

async function fast(page: Page, until: string): Promise<void> {
  await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(120));
  if ((await page.getAttribute('#btn-run', 'aria-pressed')) !== 'true') await page.click('#btn-run');
  await page.waitForFunction((p) => (window as unknown as Hook).__agentoffice.sim.state.phase === p, until, { timeout: 60000 });
}

describe('AgentOffice', () => {
  test('runs a whole project: phases, summary, replay; agents are labelled simulated', async () => {
    const { page, errors } = await openPage(browser, base);
    assert.equal(await page.getAttribute('html', 'lang'), 'en');
    assert.equal(await page.textContent('#mode-badge'), 'Simulated agents');
    assert.equal(await page.locator('#agents .agent').count(), 6);
    await fast(page, 'done');
    assert.match((await page.textContent('#panel-board')) ?? '', /Project shipped[\s\S]*7\/7 stories/);
    assert.equal(await page.locator('#phases li.now').textContent(), 'Shipped');
    assert.equal(await page.isVisible('#replay'), true);
    // Travel back to the middle of the project: unfinished work reappears.
    await page.$eval('#replay-range', (el) => {
      const r = el as HTMLInputElement;
      r.value = String(Math.floor(Number(r.max) / 2));
      r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const mid = (await page.textContent('#panel-board')) ?? '';
    assert.doesNotMatch(mid, /Project shipped/);
    await page.click('#tab-timeline');
    assert.ok((await page.locator('#timeline li').count()) > 10);
    await page.click('#replay-live');
    assert.match((await page.textContent('#panel-board')) ?? '', /Project shipped/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('a story can be assigned to a chosen developer', async () => {
    const { page, errors } = await openPage(browser, `${base}?brief=checkout`);
    await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(30));
    await page.click('#btn-run');
    await page.waitForFunction(() => document.querySelectorAll('[data-assign]').length >= 3, null, { timeout: 30000 });
    await page.click('#btn-run'); // pause to assign calmly
    const id = await page.$$eval('[data-assign]', (els) => (els.at(-1) as HTMLSelectElement).dataset.assign!);
    await page.selectOption(`[data-assign="${id}"]`, 'dev2');
    await page.waitForFunction(() => /assigned to Theo/.test(document.querySelector('#toast')?.textContent ?? ''));
    await fast(page, 'done');
    const owner = await page.evaluate(
      (tid) =>
        (
          window as unknown as {
            __agentoffice: { sim: { state: { messages: { key: string; taskId: string; from: string }[] } } };
          }
        ).__agentoffice.sim.state.messages.find((m) => m.key === 'msg.picked' && m.taskId === tid)?.from,
      id,
    );
    assert.equal(owner, 'dev2');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('new project dialog: custom brief and a bigger team', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.click('#btn-project');
    await page.fill('#custom-brief', 'Invoice exports');
    await page.selectOption('#cfg-devs', '3');
    await page.selectOption('#cfg-review', 'peer');
    await page.click('#project-start');
    assert.equal(await page.textContent('#project-title'), 'Invoice exports');
    assert.equal(await page.locator('#agents .agent').count(), 7);
    await fast(page, 'done');
    assert.match((await page.textContent('#panel-board')) ?? '', /6\/6 stories/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('optional real AI: Claude rewrites messages with the user key, never stored by default', async () => {
    const { page, errors } = await openPage(browser, base);
    const seen: { key: string | null; browser: string | null; body: string }[] = [];
    await page.route('https://api.anthropic.com/v1/messages', async (route) => {
      const h = route.request().headers();
      seen.push({
        key: h['x-api-key'] ?? null,
        browser: h['anthropic-dangerous-direct-browser-access'] ?? null,
        body: route.request().postData() ?? '',
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ content: [{ type: 'text', text: 'Written by the model for this test.' }] }),
      });
    });
    await page.click('#btn-ai');
    await page.check('input[name=provider][value=anthropic]');
    await page.fill('#ai-key', 'sk-test-123');
    await page.click('#ai-form button[value=save]');
    assert.equal(await page.textContent('#mode-badge'), 'Real AI messages');
    await page.click('#tab-timeline');
    await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(8));
    await page.click('#btn-run');
    await page.waitForSelector('#timeline .tag-ai', { timeout: 30000 });
    assert.match((await page.textContent('#timeline')) ?? '', /Written by the model for this test\./);
    assert.equal(seen[0]?.key, 'sk-test-123');
    assert.equal(seen[0]?.browser, 'true');
    assert.match(seen[0]!.body, /claude-haiku-5-5/);
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    assert.doesNotMatch(stored, /sk-test-123/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('AI errors fall back to simulated messages and switch AI off', async () => {
    const { page } = await openPage(browser, base);
    await page.route('https://api.anthropic.com/v1/messages', (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: '{}',
      }),
    );
    await page.click('#btn-ai');
    await page.check('input[name=provider][value=anthropic]');
    await page.fill('#ai-key', 'bad');
    await page.click('#ai-form button[value=save]');
    await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(8));
    await page.click('#btn-run');
    await page.waitForFunction(() => document.querySelector('#mode-badge')?.textContent === 'Simulated agents', null, {
      timeout: 30000,
    });
    assert.notEqual(await phase(page), 'done');
    await page.close();
  });

  test('English by default; French switch translates the office and persists', async () => {
    const { page, errors } = await openPage(browser, base);
    assert.equal(await page.textContent('#btn-lang'), 'FR');
    await page.click('#btn-lang');
    assert.equal(await page.getAttribute('html', 'lang'), 'fr');
    assert.equal(await page.textContent('#mode-badge'), 'Agents simulés');
    assert.equal(await page.textContent('#project-title'), 'Connexion sans mot de passe par lien magique');
    assert.equal(await page.textContent('#tab-timeline'), 'Fil');
    await page.reload();
    assert.equal(await page.textContent('#btn-lang'), 'EN');
    await page.click('#btn-lang');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('first visit onboarding, keyboard run/pause, mobile without overflow', async () => {
    const { page, errors } = await openPage(browser, base, { onboarding: true, width: 390, height: 844 });
    assert.equal(await page.isVisible('#onboard'), true);
    await page.click('#onboard-ok');
    assert.equal(await page.getAttribute('#btn-run', 'aria-pressed'), 'true');
    await page.keyboard.press('Space');
    assert.equal(await page.getAttribute('#btn-run', 'aria-pressed'), 'false');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `overflow ${overflow}`);
    assert.deepEqual(errors, []);
    await page.close();
  });
});
