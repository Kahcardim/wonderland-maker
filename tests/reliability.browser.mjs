import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {after,before,test} from 'node:test';
import {chromium,devices,webkit} from 'playwright';
import {blankProject,makeClip} from '../dist/model.js';

const safari = process.env.MAKER_BROWSER === 'webkit';
const photo = {name:'demo-poster.jpg',mimeType:'image/jpeg',buffer:await readFile('dist/assets/demo-poster.jpg')};
const options = {timeout:45000};
let browser, server, origin;

before(async () => {
  server = spawn(process.execPath,['scripts/serve.mjs'],{
    env:{...process.env,HOST:'127.0.0.1',PORT:'0'},
    stdio:['ignore','pipe','inherit'],
  });
  origin = (await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1);
  browser = await (safari ? webkit : chromium).launch({
    executablePath:safari ? undefined : process.env.MAKER_CHROMIUM,
  });
});
after(async () => {
  await browser?.close();
  server?.kill();
});

async function session(t, mobile=false) {
  const context = await browser.newContext({
    ...(mobile ? devices['Pixel 7'] : {}),
    viewport:mobile ? {width:390,height:740} : {width:1280,height:800},
    acceptDownloads:true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors,[],'Erros JavaScript sem tratamento');
  });
  return page;
}
async function saved(page) {
  const status = page.locator('#save-state');
  try {
    await page.getByText('Salvo neste navegador',{exact:true}).waitFor({timeout:6000});
  } catch (error) {
    throw Error('Estado do salvamento: '+await status.textContent()+' | '+await page.locator('#toast').textContent(), {cause:error});
  }
}
async function blank(page) {
  await page.goto(origin+'/editor.html?template=blank&ratio=9:16');
  await page.waitForFunction(() => !location.search);
  await saved(page);
}
async function readProject(page) {
  await page.getByRole('button',{name:'Projetos',exact:true}).click();
  const pending = page.waitForEvent('download');
  await page.getByRole('button',{name:/Baixar projeto \.alice/}).click();
  const file = await pending;
  assert.equal(await file.failure(),null);
  await page.keyboard.press('Escape');
  return JSON.parse(await readFile(await file.path(),'utf8'));
}
async function loadProject(page,raw) {
  await page.locator('#project-input').setInputFiles({
    name:'qa.alice',mimeType:'application/json',
    buffer:Buffer.from(typeof raw === 'string' ? raw : JSON.stringify(raw)),
  });
}
async function addPhoto(page) {
  await page.locator('#media-input').setInputFiles(photo);
  await page.getByRole('button',{name:'Adicionar demo-poster.jpg'}).click();
  await saved(page);
}

test('WM-01 · mídia e edição persistem após recarregar',options,async t => {
  const page = await session(t);
  await blank(page);
  await addPhoto(page);
  await page.getByLabel('Nome do projeto').fill('Sessão recuperada');
  await page.getByLabel('Nome do projeto').press('Tab');
  await saved(page);
  await page.reload();
  await page.getByRole('button',{name:/demo-poster\.jpg, início/}).waitFor();
  assert.equal(await page.getByLabel('Nome do projeto').inputValue(),'Sessão recuperada');
  assert.equal(await page.locator('.missing-banner').count(),0);
  const restored = await readProject(page);
  assert.equal(restored.clips.length,1);
  assert.equal(restored.assets.length,1);
  assert.equal(restored.clips[0].assetId,restored.assets[0].id);
});

test('WM-02 · .alice pede mídia original e conserva o take após reconectar',options,async t => {
  const source = await session(t);
  await blank(source);
  await addPhoto(source);
  const transfer = await readProject(source);
  const destination = await session(t);
  await blank(destination);
  await loadProject(destination,transfer);
  await destination.locator('.missing-banner').waitFor();
  await destination.locator('#media-input').setInputFiles(photo);
  await destination.locator('.missing-banner').waitFor({state:'hidden'});
  const restored = await readProject(destination);
  assert.equal(restored.clips.length,1);
  assert.equal(restored.assets.length,1);
  assert.equal(restored.assets[0].id,transfer.assets[0].id);
  const original = transfer.clips[0];
  for (const [key,value] of Object.entries(original)) assert.deepEqual(restored.clips[0][key],value,key);
});

test('WM-03 · falha na gravação avisa e permite baixar a sessão em memória',options,async t => {
  const page = await session(t);
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (globalThis.qaQuota && this.name === 'projects') throw new DOMException('QA','QuotaExceededError');
      return put.apply(this,args);
    };
  });
  await blank(page);
  await addPhoto(page);
  await page.evaluate(() => { globalThis.qaQuota = true; });
  await page.getByLabel('Nome do projeto').fill('Edição em memória');
  await page.getByLabel('Nome do projeto').press('Tab');
  await page.getByText('Sem salvamento local · baixe o projeto',{exact:true}).waitFor();
  const backup = await readProject(page);
  assert.equal(backup.name,'Edição em memória');
  assert.equal(backup.clips.length,1);
});

for (const [partition,invalid] of [
  ['JSON truncado','{"version":1,'],
  ['estrutura inválida',{version:1,assets:[],clips:{}}],
]) {
  test('WM-04 · '+partition+' conserva a edição atual',options,async t => {
    const page = await session(t);
    await blank(page);
    await addPhoto(page);
    const original = await readProject(page);
    await loadProject(page,invalid);
    await page.locator('#toast.error').waitFor();
    assert.deepEqual(await readProject(page),original);
  });
}

test('WM-05 · mídia corrompida não bloqueia a importação válida seguinte',options,async t => {
  const page = await session(t);
  await blank(page);
  await page.locator('#media-input').setInputFiles({
    name:'foto-corrompida.png',mimeType:'image/png',buffer:Buffer.from('PNG inválido'),
  });
  await page.locator('#toast.error').filter({hasText:'foto-corrompida.png'}).waitFor();
  await addPhoto(page);
  const project = await readProject(page);
  assert.equal(project.assets.length,1);
  assert.equal(project.assets[0].name,'demo-poster.jpg');
  assert.equal(project.clips.length,1);
});

test('WM-06 · SRT adjacente importa e sobreposição de 1 ms preserva as legendas',options,async t => {
  const page = await session(t);
  await blank(page);
  await page.getByRole('button',{name:'Legendas',exact:true}).click();
  const open = page.getByRole('button',{name:'Importar SRT',exact:true});
  const dialog = page.getByRole('dialog',{name:'Importar legendas SRT'});
  const input = dialog.getByLabel('Conteúdo SRT');
  const apply = dialog.getByRole('button',{name:'Importar legendas',exact:true});
  await open.click();
  await input.fill('1\n00:00:00,000 --> 00:00:01,000\nPrimeira\n\n2\n00:00:01,000 --> 00:00:02,000\nSegunda');
  await apply.click();
  await dialog.waitFor({state:'hidden'});
  await open.click();
  await input.fill('1\n00:00:00,000 --> 00:00:01,001\nSobreposta\n\n2\n00:00:01,000 --> 00:00:02,000\nFalha');
  await apply.click();
  await dialog.locator('#srt-error').filter({hasText:/sobrep/i}).waitFor();
  await page.keyboard.press('Escape');
  const project = await readProject(page);
  assert.deepEqual(project.clips.map(({text,start,duration})=>[text,start,duration]),[
    ['Primeira',0,1],['Segunda',1,1],
  ]);
});

test('WM-07 · limites de 5 minutos e 180 MB', {...options,skip:safari && 'Codec verificado no Chromium'}, async t => {
  const page = await session(t);
  await blank(page);
  const outcomes = await page.evaluate(async () => {
    const {exportProject} = await import('./exporter.js');
    const {blankProject,makeClip} = await import('./model.js');
    const project = blankProject();
    project.clips = [{...makeClip({type:'text',name:'Limites'},'t1'),text:'Limites'}];
    const results = [];
    for (const [duration,bitrate] of [[299.999,2e6],[300,2e6],[300.001,2e6],[179.999,8e6],[180,8e6],[180.001,8e6]]) {
      project.clips[0].duration = duration;
      try {
        await exportProject(project,new Map(),{format:'mp4',fps:30,height:480,bitrate},()=>{},AbortSignal.abort());
        results.push('exportado');
      } catch(error) {
        results.push(error.name === 'AbortError' ? 'válido' : error.message.match(/5 minutos|180 MB/)?.[0] ?? error.message);
      }
    }
    return results;
  });
  assert.deepEqual(outcomes,['válido','válido','5 minutos','válido','válido','180 MB']);
});

test('WM-08 · cancela e repete exportação de MP4 vertical com áudio', {
  timeout:120000,skip:safari && 'MP4 validado no Chromium',
}, async t => {
  const page = await session(t,true);
  await page.addInitScript(() => {
    const decode = window.createImageBitmap.bind(window);
    window.createImageBitmap = async (...args) => {
      if (window.qaBlockImage) {
        window.qaBlockImage = false;
        await new Promise(resolve => { window.qaReleaseImage = resolve; });
      }
      return decode(...args);
    };
  });
  await blank(page);
  const project = blankProject();
  project.name = 'Exportação QA vertical';
  project.ratio = '9:16';
  const image = {id:'qa-image',name:'Quadro',type:'image',duration:5,demoPath:'./assets/demo-poster.jpg'};
  const audio = {id:'qa-audio',name:'Som',type:'audio',duration:12,demoPath:'./assets/demo-sound.wav'};
  project.assets = [image,audio];
  project.clips = [{...makeClip(image,'v1'),duration:2},{...makeClip(audio,'a1'),duration:2}];
  await loadProject(page,project);
  await page.waitForFunction(() => document.querySelector('#project-name').value==='Exportação QA vertical' &&
    document.querySelector('#timeline-position').max==='2');
  await page.getByRole('button',{name:'Exportar vídeo',exact:true}).tap();
  const dialog = page.getByRole('dialog',{name:'Pronto para ganhar o mundo?'});
  await dialog.getByLabel('Resolução').selectOption('480');
  const start = dialog.getByRole('button',{name:'Exportar vídeo',exact:true});
  await page.evaluate(() => { window.qaBlockImage = true; });
  await start.tap();
  await page.waitForFunction(() => Boolean(window.qaReleaseImage));
  await dialog.getByRole('button',{name:'Cancelar exportação'}).tap();
  await page.evaluate(() => window.qaReleaseImage());
  await dialog.getByText('Exportação cancelada. Seu projeto continua aqui.',{exact:true}).waitFor();
  assert.ok(await start.isEnabled());
  assert.ok(await page.locator('#export-result').isHidden());

  const pending = page.waitForEvent('download',{timeout:90000});
  await start.tap();
  const download = await pending;
  assert.equal(await download.failure(),null);
  assert.match(download.suggestedFilename(),/\.mp4$/u);
  const file = await download.path();
  const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
  const v = probe.streams.find(stream=>stream.codec_type==='video');
  const a = probe.streams.find(stream=>stream.codec_type==='audio');
  assert.deepEqual([v.codec_name,v.width,v.height,v.r_frame_rate,Number(v.nb_frames),a.codec_name,a.channels],
    ['h264',480,854,'30/1',60,'aac',2]);
  assert.ok(Math.abs(Number(v.start_time)-Number(a.start_time)) <= 1/30);
  assert.ok(Math.abs(Number(v.duration)-Number(a.duration)) <= .05);
  assert.ok(Math.abs(Number(probe.format.duration)-2) <= .05);
  execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-']);
  const pcm = execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-f','s16le','-']);
  let peak = 0;
  for(let i=0;i<pcm.length;i+=2) peak = Math.max(peak,Math.abs(pcm.readInt16LE(i)));
  assert.ok(peak>184,'A trilha exportada contém sinal de áudio');
});
