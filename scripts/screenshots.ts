// Regenerates README screenshots and the social card from the built app (run `npm run build` first).
import { readFileSync } from 'node:fs';
import { launch, openPage, startServer } from '../tests/e2e/harness';

type Hook = { __agentoffice: { sim: { state: { phase: string; now: number } }; setSpeed(n: number): void } };
const { server, url } = await startServer();
const browser = await launch();
try {
  const { page } = await openPage(browser, `${url}?brief=checkout`, { width: 1600, height: 900 });
  await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(6));
  await page.click('#btn-run');
  await page.waitForFunction(
    () => {
      const s = (window as unknown as Hook).__agentoffice.sim.state;
      return s.phase === 'build' && s.now > 700;
    },
    null,
    { timeout: 120000 },
  );
  await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(1));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'docs/screenshot-office.jpg', type: 'jpeg', quality: 86 });

  await page.evaluate(() => (window as unknown as Hook).__agentoffice.setSpeed(120));
  await page.waitForFunction(() => (window as unknown as Hook).__agentoffice.sim.state.phase === 'done', null, {
    timeout: 120000,
  });
  await page.click('#tab-timeline');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'docs/screenshot-shipped.jpg', type: 'jpeg', quality: 86 });
  await page.close();

  const shot = readFileSync('docs/screenshot-office.jpg').toString('base64');
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.setContent(`<!doctype html><html><body style="margin:0;width:1200px;height:630px;overflow:hidden;background:#f6efe4;font-family:Inter,system-ui,sans-serif;color:#2b2118">
    <div style="position:absolute;left:64px;top:70px;width:470px">
      <div style="font:700 15px ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#e2643c;text-transform:uppercase">Evo Dev Solutions</div>
      <div style="font:800 68px Georgia,serif;letter-spacing:-.01em;margin:18px 0 10px">AgentOffice</div>
      <div style="font-size:31px;line-height:1.2;font-weight:600">A software company<br>run by agents.</div>
      <div style="font-size:19px;line-height:1.45;color:#85715c;margin-top:22px">Product owner, architect, developers, tester and DevOps plan, build, review, test and ship, live.</div>
      <div style="display:inline-block;margin-top:30px;padding:8px 14px;border:1px solid rgba(183,121,31,.6);border-radius:999px;color:#b7791f;font:700 13px ui-monospace,Menlo,monospace;letter-spacing:.12em">● SIMULATED AGENTS · OPTIONAL REAL AI</div>
    </div>
    <img src="data:image/jpeg;base64,${shot}" style="position:absolute;left:575px;top:84px;width:820px;border-radius:14px;border:1px solid rgba(226,100,60,.35);box-shadow:0 30px 80px rgba(80,50,20,.25)">
  </body></html>`);
  await card.screenshot({ path: 'public/social-card.jpg', type: 'jpeg', quality: 88 });
  await card.close();
} finally {
  await browser.close();
  server.close();
}
