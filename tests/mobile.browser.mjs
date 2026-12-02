import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium, devices, webkit } from 'playwright';
import { buildTemplate } from '../dist/templates.js';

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

      await page.locator('#timeline-position').waitFor({ state: 'attached' });
      await page.waitForFunction(() => document.querySelector('#timeline-position').max === '15');
      assert.ok(await checkNoOverflow(), `Editor excede a largura em ${width}px`);

      const viewer = page.locator('.viewer');
      const timeline = page.locator('#workspace-timeline');
      const workspaceLayout = page.getByRole('combobox', { name: 'Disposição da área de trabalho' });
      const originalViewer = (await viewer.boundingBox()).height;
      const originalTimeline = (await timeline.boundingBox()).height;
      const layoutToggle = page.getByRole('button', { name: 'Disposição da área de trabalho' });
      const layoutMenu = page.getByRole('group', { name: 'Modos de visualização' });
      async function chooseLayout(value, name) {
        if (!touch) return workspaceLayout.selectOption(value);
        await press(layoutToggle);
        await press(layoutMenu.getByRole('button', { name, exact: true }));
        await layoutMenu.waitFor({ state: 'hidden' });
      }
      await chooseLayout('preview', 'Prévia maior');
      assert.ok((await viewer.boundingBox()).height > originalViewer, 'Prévia maior');
      await chooseLayout('timeline', 'Linha do tempo maior');
      assert.ok((await timeline.boundingBox()).height > originalTimeline, 'Linha do tempo maior');
      await chooseLayout('balanced', 'Equilibrado');
      assert.ok(await checkNoOverflow());

      const focusButton = page.getByRole('button', { name: 'Ampliar prévia' });
      const normalStage = (await page.locator('#stage').boundingBox()).height;
      await press(focusButton);
      const focusDialog = page.getByRole('dialog', { name: 'Prévia ampliada' });
      await focusDialog.getByRole('button', { name: 'Reproduzir' }).waitFor();
      assert.ok((await page.locator('#stage').boundingBox()).height > normalStage);
      await press(focusDialog.getByRole('button', { name: 'Voltar à edição' }));
      await focusDialog.waitFor({ state: 'hidden' });
      await focusButton.waitFor();

      await press(page.getByRole('button', { name: 'Buscar clipes' }));
      const index = page.getByRole('dialog', { name: 'Clipes da linha do tempo' });
      await index.getByLabel('Filtrar por faixa').selectOption('c1');
      const search = index.getByRole('searchbox', { name: 'Buscar por nome ou texto' });
      await search.fill('cenario');
      const match = index.getByRole('button', { name: /cenário da sua próxima/iu });
      await match.waitFor();
      await press(match);
      await index.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('.clip.caption').first().getAttribute('aria-pressed'), 'true');

      const timelineScroller = page.locator('#timeline-scroll');
      const excessX = () => timelineScroller.evaluate(el => el.scrollWidth - el.clientWidth);
      await press(page.getByRole('button', { name: 'Aumentar zoom' }));
      if (touch) assert.ok(await excessX() > 10);
      await press(page.locator('#zoom-fit'));
      assert.ok(await excessX() <= 2, 'Enquadrar mostra o projeto inteiro');

      const timelineHandle = page.getByRole('separator', { name: 'Altura da linha do tempo' });
      if (touch) {
        await timelineHandle.waitFor();
        const startingHeight = Number(await timelineHandle.getAttribute('aria-valuenow'));
        const startingPreview = (await viewer.boundingBox()).height;
        if (width === 390 && !useWebKit) {
          const client = await context.newCDPSession(page);
          await timelineHandle.scrollIntoViewIfNeeded();
          const grip = await timelineHandle.boundingBox();
          const x = Math.round(grip.x + grip.width / 2);
          const y = Math.round(grip.y + grip.height / 2);
          await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + 45 }] });
          await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await client.detach();
        } else {
          await timelineHandle.press('Shift+ArrowDown');
        }
        assert.ok(Number(await timelineHandle.getAttribute('aria-valuenow')) < startingHeight);
        assert.ok((await viewer.boundingBox()).height > startingPreview);
        assert.equal(await layoutToggle.innerText(), 'Personalizado');
        if (width === 390) {
          await page.reload();
          await page.waitForFunction(() => document.querySelector('#timeline-position').max === '15');
          assert.equal(await layoutToggle.innerText(), 'Personalizado');
        }
        await chooseLayout('balanced', 'Equilibrado');
        const rail = page.locator('.rail');
        const railBox = await rail.boundingBox();
        const viewerBox = await viewer.boundingBox();
        const timelineBox = await timeline.boundingBox();
        assert.ok(railBox.x + railBox.width <= viewerBox.x + 1);
        assert.ok(Math.abs(railBox.y - viewerBox.y) < 2);
        assert.ok(Math.abs(viewerBox.y + viewerBox.height + (await timelineHandle.boundingBox()).height - timelineBox.y) < 2);
        assert.ok(await rail.evaluate(el => el.scrollWidth - el.clientWidth <= 1));
        const tracks = page.locator('#timeline-scroll .lane');
        assert.equal(await tracks.count(), 5);
        const labels = page.locator('#track-labels');
        await labels.getByText('Legendas', { exact: true }).waitFor();
        await labels.getByText('Vídeo principal', { exact: true }).waitFor();
        await press(rail.getByRole('button', { name: 'Legendas', exact: true }));
        const captionDrawer = page.getByRole('complementary', { name: 'Studio de legendas' });
        await captionDrawer.getByRole('button', { name: 'Adicionar legenda' }).waitFor();
        assert.ok(await captionDrawer.evaluate(panel => panel.parentElement.matches('.workspace')));
        assert.equal(await page.locator('dialog[open]').count(), 0);
        assert.ok(await page.getByRole('button', { name: 'Reproduzir' }).isEnabled());
        await captionDrawer.getByRole('button', { name: 'Gerar legendas do vídeo' }).waitFor();
        await press(captionDrawer.getByRole('button', { name: 'Fechar painel de ferramentas' }));
        await captionDrawer.waitFor({ state: 'hidden' });
      } else {
        const value = handle => handle.getAttribute('aria-valuenow').then(Number);
        const before = await value(timelineHandle);
        const grip = await timelineHandle.boundingBox();
        await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
        await page.mouse.down();
        await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2 + 45, { steps: 5 });
        await page.mouse.up();
        assert.ok(await value(timelineHandle) < before, 'Arrastar para baixo amplia a prévia');
        assert.ok((await viewer.boundingBox()).height > originalViewer);
        assert.equal(await workspaceLayout.inputValue(), 'custom');

        const libraryHandle = page.getByRole('separator', { name: 'Largura da biblioteca' });
        const libraryBefore = (await page.locator('#workspace-library').boundingBox()).width;
        await libraryHandle.press('Shift+ArrowRight');
        assert.equal((await page.locator('#workspace-library').boundingBox()).width, libraryBefore + 40);
        const inspectorHandle = page.getByRole('separator', { name: 'Largura das propriedades' });
        const inspectorBefore = await value(inspectorHandle);
        await inspectorHandle.press('ArrowLeft');
        assert.equal(await value(inspectorHandle), inspectorBefore + 10);
        await timelineHandle.press('Home');
        assert.equal(await value(timelineHandle), Number(await timelineHandle.getAttribute('aria-valuemin')));

        await page.reload();
        await page.waitForFunction(() => document.querySelector('#timeline-position').max === '15');
        assert.equal(await workspaceLayout.inputValue(), 'custom');
        assert.equal(await value(libraryHandle), libraryBefore + 40);
        assert.equal(await value(inspectorHandle), inspectorBefore + 10);
        await timelineHandle.dblclick();
        assert.equal(await workspaceLayout.inputValue(), 'balanced');
        assert.ok(await checkNoOverflow());
      }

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
      if (width <= 520) await press(page.getByRole('button', { name: 'Tempo e clipes' }));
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
        const inspector = page.locator('#workspace-inspector');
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
      if (width === 390) {
        const captionTab = page.locator('.rail').getByRole('button', { name: 'Legendas', exact: true });
        const beforeCaptions = await page.locator('.clip.caption').count();
        await press(captionTab);
        const drawer = page.getByRole('complementary', { name: 'Studio de legendas' });
        await press(drawer.getByRole('button', { name: 'Adicionar legenda' }));
        await drawer.waitFor({ state: 'hidden' });
        assert.equal(await captionTab.getAttribute('aria-expanded'), 'false');
        assert.equal(await page.locator('.clip.caption').count(), beforeCaptions + 1);
        assert.equal(await page.locator('.clip.caption[aria-pressed=true]').count(), 1);

        const longEdit = buildTemplate('casa');
        longEdit.clips.filter(clip => clip.type === 'image').at(-1).duration = 120;
        await page.locator('#project-input').setInputFiles({
          name: 'projeto-longo.alice',
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify(longEdit))
        });
        await page.waitForFunction(() => Number(document.querySelector('#timeline-position').max) > 120);
        await press(page.locator('#zoom-fit'));
        assert.ok(await excessX() <= 2, 'Projeto longo cabe em Ver tudo');
        assert.ok(await page.locator('#ruler-scale .ruler-mark').count() < 25);

        await page.goto(origin + '/editor.html?template=festa-tour');
        await page.waitForFunction(() => !location.search && document.querySelector('#project-name').value === 'Tour do espaço');
        const takes = page.locator('#lanes [data-track="v1"] .clip');
        const firstTake = takes.first();
        await firstTake.waitFor();
        assert.ok(await page.locator('#timeline-navigation').isHidden());
        await firstTake.tap();
        assert.equal(await firstTake.getAttribute('aria-pressed'), 'true');
        const tappedTime = await page.locator('#timeline-position').inputValue().then(Number);
        assert.ok(tappedTime > .05 && tappedTime < 3, 'Toque posiciona o cursor dentro do take');

        const takeEditor = page.getByRole('button', { name: 'Editar clipe' });
        await takeEditor.tap();
        const takeInspector = page.locator('#workspace-inspector');
        const takeDuration = takeInspector.getByLabel('Duração (s)');
        await takeDuration.fill('2.6');
        await takeDuration.press('Tab');
        assert.equal(await takeInspector.getByLabel('Duração (s)').inputValue(), '2.6');
        await takeInspector.getByRole('button', { name: 'Fechar propriedades' }).tap();

        if (!useWebKit) {
          await page.getByRole('button', { name: 'Encaixe magnético' }).tap();
          const trim = firstTake.locator('[data-trim=right]');
          assert.equal(await trim.evaluate(el => getComputedStyle(el).touchAction), 'none');
          const client = await context.newCDPSession(page);
          await trim.scrollIntoViewIfNeeded();
          const grip = await trim.boundingBox();
          const x = Math.round(grip.x + grip.width / 2);
          const y = Math.round(grip.y + grip.height / 2);
          const previous = await firstTake.evaluate(el => parseFloat(el.style.width));
          await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 8, y }] });
          await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          assert.ok(await firstTake.evaluate(el => parseFloat(el.style.width)) < previous);
          await client.detach();
        }

        await firstTake.tap();
        const beforeSplit = await takes.count();
        await page.getByRole('button', { name: 'Dividir clipe' }).tap();
        assert.equal(await takes.count(), beforeSplit + 1);
        assert.equal(await page.locator('#lanes [data-track="v1"] .clip[aria-pressed=true]').count(), 1);

        await page.goto(origin + '/editor.html?template=festa-tour');
        await page.waitForFunction(() => !location.search && document.querySelector('#project-name').value === 'Tour do espaço');
        const replacementTake = page.locator('#lanes [data-track="v1"] .clip').first();
        const takeId = await replacementTake.getAttribute('data-clip');
        const takeWidth = await replacementTake.evaluate(el => el.style.width);
        await page.locator('#preview').tap();
        const replaceButton = page.getByRole('button', {name:'Trocar mídia', exact:true});
        await replaceButton.tap();
        const replacementPanel = page.locator('#replace-media-section');
        await replacementPanel.getByRole('button', {name:'Escolher do dispositivo'}).waitFor();
        assert.equal(await replacementTake.getAttribute('aria-pressed'), 'true');
        async function chooseFromDevice(path) {
          const dialog = page.waitForEvent('filechooser');
          await replacementPanel.getByRole('button', {name:'Escolher do dispositivo'}).tap();
          await (await dialog).setFiles(path);
        }
        await chooseFromDevice('dist/assets/demo-poster.jpg');
        await page.waitForFunction(() => document.querySelector('#lanes [data-track="v1"] .clip').textContent.includes('demo-poster.jpg'));
        assert.equal(await replacementTake.getAttribute('data-clip'), takeId);
        assert.equal(await replacementTake.evaluate(el => el.style.width), takeWidth);
        assert.equal(await takes.count(), 5);
        await replacementPanel.waitFor({state:'hidden'});
        if (!useWebKit) {
          await replaceButton.tap();
          await chooseFromDevice('dist/assets/demo-film.mp4');
          await page.waitForFunction(() => document.querySelector('#lanes [data-track="v1"] .clip').matches('.video'));
          assert.equal(await replacementTake.getAttribute('data-clip'), takeId);
          assert.equal(await replacementTake.evaluate(el => el.style.width), takeWidth);
        }
        await page.getByRole('button', {name:'Desfazer', exact:true}).tap();
        const expected = useWebKit ? 'Salão' : 'demo-poster.jpg';
        assert.match(await replacementTake.innerText(), new RegExp(expected, 'u'));
      }
      assert.deepEqual(errors, []);
      console.log(`${useWebKit ? 'WebKit' : 'Chromium'} ${width}px · galeria, painéis, busca, zoom, legendas e exportação`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server.kill();
}
