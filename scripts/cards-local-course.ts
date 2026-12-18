/** A4 exercise booklets. Render with local Chrome only. */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WORKSHOPS } from '../src/lib/curso-workshop';
import { LESSONS, COURSE_VERSION } from '../src/lib/curso-content';
import { BOARDS, chartMaximum, chartNumber } from '../src/lib/curso-charts';
import { SERIES } from '../src/lib/curso-series';
import { LABS } from '../src/lib/curso-lab';
import { projects } from '../src/lib/projects';

const image = (file: string) =>
  'data:image/webp;base64,' + readFileSync(resolve('public', file.replace(/^\//, ''))).toString('base64');
const logo = image('brand/latech-logo.webp');
const font = readFileSync('public/fonts/syne/latin.woff2').toString('base64');

const styles = `
@font-face { font-family:Syne; src:url(data:font/woff2;base64,${font});font-weight:500 800 }
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;color:#0b2536;background:white;font:15px/1.48 'Segoe UI',Arial,sans-serif}
section{display:flex;flex-direction:column;padding:12mm 16mm;width:210mm;height:296.8mm;break-after:page}
section:last-child{break-after:auto}
header,footer,.row{display:flex;align-items:center;gap:12px}
header{margin-bottom:25px;padding-bottom:15px;border-bottom:1px solid #aac5d0}
header b{font:800 21px Syne;letter-spacing:-.05em}
header img{width:53px}
header span,footer b{margin-left:auto}
header span,footer{font-size:13px;font-weight:600;color:#2c6076}
footer{margin:auto 0 0;border-top:1px solid #aac5d0;padding-top:13px}
h1,h2,h3,p,ul,li,ol,dl,dd,dt,blockquote{margin:0;padding:0;list-style:none}
h1,h2{font:720 33px/1.08 Syne;letter-spacing:-.04em;text-wrap:balance}
h2{font-size:22px;margin-top:27px}
h3{font-size:16px;line-height:1.42;margin-bottom:3px}
p{margin-top:8px;line-height:1.5;text-wrap:pretty}
.hero{background:#0b2132;color:#fff;border-radius:17px;overflow:hidden;padding:32px 28px;position:relative;isolation:isolate;min-height:189px}
.hero:before,.hero:after{content:'';position:absolute;inset:0;z-index:-1}
.hero:before{left:31%;background:var(--picture) center/cover no-repeat}
.hero:after{background:linear-gradient(90deg,#0b2132 30%,#0b2132e6 50%,#0b213222 100%)}
.hero h1{max-width:92%;margin-top:15px;text-shadow:0 2px 6px #04142266}
.hero p{font-size:15px;max-width:70%;color:#e6f4fb;font-weight:600}
.kicker{font:600 12px Consolas,monospace;text-transform:uppercase;letter-spacing:.1em;color:#156584;display:block;margin-bottom:9px}
.hero .kicker{color:#7feaff}
.headline{margin:24px 0 16px}
.points{display:grid;gap:13px}
.points li{display:flex;gap:14px;line-height:1.36;font-size:14px}
.num{color:#0d6282;flex:0 0 26px;font:600 15px Consolas,monospace;margin-top:3px}
blockquote{margin:22px 0;padding:18px 22px;background:#edf6fa;border-radius:10px;font-size:15px;line-height:1.5}
blockquote b{display:block;color:#10536f;font-size:14px;margin-bottom:6px}
.chart{margin:24px 0;border:1px solid #c5dbe3;border-radius:14px;padding:20px 24px}
.chart .row{justify-content:space-between}
.chart small{font-size:12px;color:#375669}
.chart h3{margin:0}
.chart .unit{text-transform:uppercase;font:600 12px Consolas,monospace;letter-spacing:.05em}
.metric{display:grid;grid-template-columns:162px 1fr;gap:10px;margin-top:18px;align-items:center;font-size:13px;font-weight:600}
.metric .bar{display:grid;grid-template-columns:1fr 78px;align-items:center;gap:12px}
.metric .bar + .bar{margin-top:5px}
.bar>strong{text-align:right;font-size:13px;line-height:1.1;font-variant-numeric:tabular-nums}
.axis{height:11px;width:100%;background:#edf4f7;border-radius:3px}
.axis i{display:block;height:100%;border-radius:3px}
.bar:first-child .axis i,.legend span:first-child:before{background:#0c5d82}
.bar:last-child .axis i,.legend span:last-child:before{background:#168d9e}
.legend{display:flex;gap:32px;font-size:13px;margin-top:20px;padding-top:13px;border-top:1px solid #d5e5ea}
.legend span{display:inline-flex;align-items:center;gap:8px}
.legend span:before{content:'';width:12px;height:12px;border-radius:3px}
.ticks{display:grid;gap:11px;margin:15px 0 25px}
.ticks li{display:flex;gap:12px;font-size:15px;line-height:1.45}
.ticks li:before{content:'';width:17px;height:17px;border-radius:4px;flex-shrink:0;border:1px solid #588399;margin-top:3px}
.ask{margin-top:22px}
.rule{height:32px;border-bottom:1px solid #a6c1cc}
.rule span{font-size:13px;color:#386781}
.details{font-size:14px;color:#294c5b}
.planning{display:flex;flex-direction:column;justify-content:space-between;gap:14px;flex:1;max-height:160px;margin-bottom:25px}
.links{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:15px}
.links div{height:87px;display:flex;align-items:flex-end;position:relative;padding:10px 12px;background-position:center;background-size:cover;color:white;font-size:13px;line-height:1.25;font-weight:650;border-radius:9px}
dl{display:grid;grid-template-columns:90px 1fr;gap:11px 16px;margin-top:16px;font-size:14px;line-height:1.45}
dt{font-weight:bold;color:#0f5a74}
dd{color:#113344}
.task{background:#e8f4f9;border-radius:12px;padding:20px 22px;margin:17px 0}
.task h3{color:#124f69}
.task p{margin-top:4px}
.answers{display:grid;gap:17px;margin-top:19px}
.answers li{font-size:14px;line-height:1.4;padding-bottom:13px;border-bottom:1px solid #c9dce6}
.answers .good{font-size:14px;margin-top:5px;color:#015469;font-weight:600}
.answers p{font-size:14px;margin-top:5px}
.debrief{margin-top:14px}
.debrief p{font-size:14px;margin-top:4px}
.small h3{font-size:15px}
.small .answers{gap:11px}.small .answers li{padding-bottom:10px}.small .links div{height:80px}.small h2{margin-top:19px}
.small .answers p,.small .answers .good,.small .debrief p{font-size:13px}
`;

function render(order: number) {
  const lesson = LESSONS[order];
  const w = WORKSHOPS[order];
  const lab = LABS[order];
  const board = BOARDS[order];
  const chapter = SERIES[order];
  const refs = projects.filter((p) => w.projectIds.includes(p.id));
  const header = (title: string) =>
    `<header><img src="${logo}" alt=""><b>Latech</b><span>Clase ${chapter.number} · ${title}</span></header>`;
  const footer = (n: number) =>
    `<footer><span>Escuela del estudio · Formación comercial · ${COURSE_VERSION}</span><b>${n} / 4</b></footer>`;
  const rule = (title = '') => `<div class="rule"><span>${title}</span></div>`;
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>${lesson.title} · Latech</title><style>${styles}</style>
    <section>
      ${header(lesson.skill)}
      <div class="hero" style="--picture:url(${image(chapter.backdrop)})">
        <span class="kicker">Cuaderno de trabajo · 0${order + 1}</span>
        <h1>${lesson.title}</h1>
        <p>${lesson.description}</p>
      </div>
      <h2 class="headline">${lesson.objective}</h2>
      <ol class="points">${lesson.points.map((text, j) => `<li><b class="num">0${j + 1}</b><div><h3>${lesson.cues[j]}</h3>${text}</div></li>`).join('')}</ol>
      <blockquote><b>Prueba a decirlo con tus palabras</b>«${lesson.takeaway}»</blockquote>
      ${footer(1)}
    </section>
    <section>
      ${header('Lectura de datos')}
      <span class="kicker">Análisis de un caso ficticio</span>
      <h1>${board.title}</h1>
      <p>${board.context}</p>
      <div class="chart">
        <div class="row"><h3>Comparación de las dos series</h3><span class="unit">${board.unit}</span></div>
        ${board.labels
          .map(
            (label, j) => `<div class="metric">
          <span>${label}</span>
          <div>${board.readings.map((reading) => `<div class="bar"><div class="axis"><i style="width:${(100 * reading.series[j]) / chartMaximum(board)}%"></i></div><strong>${chartNumber(reading.series[j], board.unit)}</strong></div>`).join('')}</div>
        </div>`,
          )
          .join('')}
        <div class="legend">${board.readings.map((r) => `<span>${r.text}</span>`).join('')}</div>
      </div>
      <h3>${board.question}</h3>
      <ul class="ticks">${board.challenge.map((s) => `<li>${s}</li>`).join('')}</ul>
      <h3>¿Qué dato respalda tu respuesta?</h3>
      ${rule()}${rule()}
      <h3 class="ask">¿Qué comprobarías antes de hablar con el cliente?</h3>
      ${rule()}${rule()}
      ${footer(2)}
    </section>
    <section>
      ${header('Taller')}
      <span class="kicker">Diálogo ficticio para ensayar en pareja</span>
      <h1>${w.heading}</h1>
      <dl>${w.dialogue.map(([role, line]) => `<dt>${role}</dt><dd>${line}</dd>`).join('')}</dl>
      <h2>${w.tool}</h2>
      <ul class="ticks">${w.checklist.map((x) => `<li>${x}</li>`).join('')}</ul>
      <div class="task"><h3>${lab.title}</h3><p>${lab.task}</p></div>
      <div class="planning">${rule('Necesidad y objetivo')}${rule('Información que falta')}${rule('Responsable y próxima acción con fecha')}</div>
      ${footer(3)}
    </section>
    <section>
      ${header('Corrección y referencias')}
      <span class="kicker">Comprueba tu razonamiento</span>
      <h1>Qué dicen los datos</h1>
      <div class="debrief">
        <h3>${board.challenge[board.correct]}</h3>
        ${board.readings.map((r) => `<p>${r.note}</p>`).join('')}
        <p>${board.conclusion}</p>
      </div>
      <h2>Cuatro decisiones de la guía</h2>
      <ol class="answers">${lesson.practice.map((q, j) => `<li><b>0${j + 1} · ${lesson.cues[q.guide]}</b><p class="good">${q.options[q.correctIndex]}</p><p>${q.explanation}</p></li>`).join('')}</ol>
      <h2>Referencias de Latech</h2>
      <p class="details">${w.connection}</p>
      <div class="links">${refs.map((p) => `<div style="background-image:linear-gradient(0deg,#001928e6,transparent),url(${image('district/backdrops/' + p.id + '.webp')})">${p.name}</div>`).join('')}</div>
      ${footer(4)}
    </section>
  </html>`;
}

async function main() {
  const req = createRequire(resolve('package.json'));
  const { chromium } = req(process.env.LOCAL_COURSE_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const destination = resolve('.local/curso-media', COURSE_VERSION);
  mkdirSync(destination, { recursive: true });
  try {
    const page = await browser.newPage();
    await page.route('**/*', (route: { abort: () => void }) => route.abort());
    for (const i of LESSONS.keys()) {
      await page.setContent(render(i));
      await page.evaluate(() => document.fonts.ready);
      const issues = await page.evaluate(() =>
        [...document.querySelectorAll('section')].flatMap((page, index) => {
          const padding = parseFloat(getComputedStyle(page).paddingBottom);
          const edge = page.getBoundingClientRect().bottom - padding;
          if (page.querySelector('footer')!.getBoundingClientRect().bottom - edge > 1)
            page.classList.add('small');
          const overflow = Math.ceil(page.querySelector('footer')!.getBoundingClientRect().bottom - edge);
          return overflow > 1 || page.scrollWidth > page.clientWidth + 1
            ? [{ page: index + 1, overflow }]
            : [];
        }),
      );
      if (issues.length) {
        console.error('Overflow', i + 1, issues);
        process.exitCode = 1;
        continue;
      }
      await page.pdf({
        path: resolve(destination, 'modulo-' + i + '.pdf'),
        printBackground: true,
        preferCSSPageSize: true,
        tagged: true,
      });
      console.log('Ficha', i + 1, 'generada');
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
