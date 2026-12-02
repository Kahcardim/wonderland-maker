import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium, devices, webkit } from 'playwright';

const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit']
});
let browser;
try {
  const [announcement] = await once(server.stdout, 'data');
  const origin = announcement.toString().trim().split(' ').at(-1);
  const useWebKit = process.env.MAKER_BROWSER === 'webkit';
  browser = await (useWebKit ? webkit : chromium).launch(
    process.env.MAKER_CHROMIUM ? { executablePath: process.env.MAKER_CHROMIUM } : {}
  );
  const device = devices[useWebKit ? 'iPhone 13' : 'Pixel 7'];
  for (const width of [320, 390, 768, 1366]) {
    const touch = width < 1000;
    const context = await browser.newContext({
      ...(touch ? device : {}),
      viewport: { width, height: width < 500 ? 670 : 850 },
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const press = locator => touch ? locator.tap() : locator.click();
    const checkNoOverflow = () => page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth + 1
    );

    try {
      await page.goto(origin);
      const template = page.getByRole('link', { name: 'Usar modelo Casa Góes · editorial' });
      await template.waitFor();
      assert.ok(await checkNoOverflow(), `Home excede a largura em ${width}px`);
      await press(page.getByRole('button', { name: 'Ver prévia de Casa Góes · editorial' }));
      const preview = page.getByRole('dialog', { name: 'Casa Góes · editorial' });
      await preview.getByRole('button', { name: 'Reproduzir prévia' }).waitFor();
      await press(preview.getByRole('button', { name: 'Fechar prévia' }));
      await press(template);

      await page.getByRole('slider', { name: 'Posição da prévia' }).waitFor();
      await page.waitForFunction(() => document.querySelector('#timeline-position').max === '15');
      assert.ok(await checkNoOverflow(), `Editor excede a largura em ${width}px`);

      for (const name of ['Projetos', 'Desfazer', 'Refazer', 'Exportar vídeo']) {
        const control = page.getByRole('button', { name, exact: true });
        assert.ok(await control.isVisible(), `${name} indisponível em ${width}px`);
        if (touch) assert.ok((await control.boundingBox()).height >= 44, name);
      }
      const projects = page.getByRole('button', { name: 'Projetos', exact: true });
      await projects.press('Space');
      const projectDialog = page.getByRole('dialog', { name: 'O próximo projeto começa aqui.' });
      await projectDialog.waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await page.locator(':focus').getAttribute('id'), 'projects');

      const position = page.getByRole('slider', { name: 'Posição da prévia' });
      await position.fill('2');
      assert.match(await position.getAttribute('aria-valuetext'), /^2\.00 de 15\.00/);

      const clip = page.locator('.clip.caption').first();
      await clip.waitFor();
      if (touch) await press(clip);
      else await clip.press('Enter');
      assert.equal(await clip.getAttribute('aria-pressed'), 'true');
      const chooseClip = page.getByRole('combobox', { name: 'Selecionar clipe' });
      await chooseClip.selectOption('');
      assert.equal(await clip.getAttribute('aria-pressed'), 'false');
      await chooseClip.selectOption(await clip.getAttribute('data-clip'));
      assert.equal(await clip.getAttribute('aria-pressed'), 'true');

      const toggle = page.getByRole('button', { name: 'Ajustes de propriedades' });
      if (touch) {
        await press(toggle);
        const inspector = page.getByRole('dialog', { name: 'Propriedades' });
        await inspector.getByLabel('Duração (s)').waitFor();
        await press(inspector.getByRole('button', { name: 'Fechar propriedades' }));
        assert.equal(await page.locator(':focus').getAttribute('id'), 'inspector-toggle');
        const dragMode = page.getByRole('button', { name: 'Arrastar clipes' });
        await press(dragMode);
        assert.equal(await dragMode.getAttribute('aria-pressed'), 'true');
        assert.equal(await clip.evaluate(el => getComputedStyle(el).touchAction), 'none');
        if (width === 390 && !useWebKit) {
          const client = await context.newCDPSession(page);
          await clip.scrollIntoViewIfNeeded();
          const box = await clip.boundingBox();
          const x = Math.round(box.x + box.width / 2);
          const y = Math.round(box.y + box.height / 2);
          const clipPosition = await clip.evaluate(el => el.style.left);
          await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 25, y }] });
          await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          assert.notEqual(await clip.evaluate(el => el.style.left), clipPosition);
          await client.detach();
        }
        await dragMode.press('Space');
        assert.equal(await clip.evaluate(el => getComputedStyle(el).touchAction), 'auto');
      } else {
        assert.ok(await page.getByLabel('Duração (s)').isVisible());
        const positions = await page.locator('.rail,.library,.viewer').evaluateAll(items =>
          items.map(node => node.getBoundingClientRect().left)
        );
        assert.ok(positions[1] < positions[2] && positions[2] < positions[0]);
      }

      await press(page.getByRole('button', { name: 'Exportar vídeo', exact: true }));
      const exportDialog = page.getByRole('dialog', { name: 'Pronto para ganhar o mundo?' });
      await exportDialog.getByLabel('Formato').waitFor();
      assert.equal(await exportDialog.getByLabel('Formato').inputValue(), 'mp4');
      await press(exportDialog.getByRole('button', { name: 'Fechar' }));
      assert.deepEqual(errors, []);
      console.log(`${useWebKit ? 'WebKit' : 'Chromium'} ${width}px · galeria, prévia, projetos, clipes, propriedades e exportação`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server.kill();
}
