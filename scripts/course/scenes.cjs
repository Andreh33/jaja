/* eslint-disable @typescript-eslint/no-require-imports -- Offline Node graphics toolkit. */
const { C, clamp, mix, ease, two, PI, sin } = require('./kit.cjs');

const heads = [
  [
    'Colegio Santo Tomás',
    'El móvil de una familia',
    'Llamada de admisión',
    'La familia quiere saber',
    'Apunta el recorrido',
  ],
  ['Una consulta de toldos', '«Necesito un toldo»', '¿Conocemos la localidad?', 'Primero, escuchar'],
  ['Buscar por modelo', '¿Qué pieza necesitas?', '¿Compra o consulta?', 'Dos rutas en la tienda'],
  [
    'Dos vehículos',
    '¿Cuál quieres probar?',
    'Dos referencias',
    'Un cambio de criterio',
    'La selección viaja',
  ],
  ['Dos propuestas', '¿Qué queda por hacer?', 'Fotos y variantes', 'El mismo encargo'],
  ['Cambio de visita', '¿Quién recoge el aviso?', 'Área cliente', 'Ficha de la sede'],
];
const body = [
  [
    'El lunes abre el plazo de admisión.',
    'Diez minutos con dirección para entender el problema.',
    'Diseño web, tiendas y herramientas a medida.',
    'Andrés Rubio y Luis Grondona\nPuebla de la Calzada, Badajoz.',
    'Qué buscaba la familia y dónde tuvo que pedir ayuda.',
  ],
  [
    '«Me gustaría recibir más solicitudes por WhatsApp».',
    'De 30 solicitudes, 12 necesitaban una segunda llamada.',
    'Si mañana entran otras 30, ¿cuáles podrás responder?',
    'Pide el último mensaje que necesitó una aclaración.',
  ],
  [
    'La pieza se identifica con un código en la carcasa.',
    '120 Mark II\nReferencia 967861903',
    '¿Hace falta comprobar la compatibilidad con el taller?',
    'Un catálogo para consultar o una tienda para comprar.',
  ],
  [
    'Antes de abrir la demo, identifica la decisión pendiente.',
    '«Me gustaría comparar dos modelos y pedir una prueba».',
    'Los datos de la demo son ficticios.',
    'Para elegir un vehículo pueden pesar más el uso y el cambio.',
    'El cliente llega a la consulta con los dos modelos.',
  ],
  [
    '«Nos han dado un precio más bajo por la tienda».',
    '¿Quién prepara las fichas y quién envía las fotos?',
    'Un archivo preparado ahorra trabajo de clasificación.',
    'Compara las dos ofertas sobre el mismo pedido.',
  ],
  [
    '«Nos viene mejor el viernes por la tarde».',
    'Tu compañera debe retomar la petición mañana.',
    'Entra en Trabajadores para abrir el sistema comercial.',
    'Comprueba negocio, oficina y contacto antes de crear otra.',
  ],
];
const background = (p) =>
  p.md === 2 ? '/estudio/120-mark-ii.webp' : p.md === 3 ? '/estudio/ford-kuga.webp' : p.bg;
function variants(d, p) {
  const { photo, txt, line, move, fade, box, disk, wrap, icon, tag, windowed, tick, click, ring, grid } = d;
  const { index: i, md, k, local: t, u, bg, shot, at, since } = p;
  const now = at(i, -0.18, 0.74),
    go = (index = 0, delay = 0, speed = 0.66) => at(index, delay, speed);
  const pop = (n, x, y, fn, delay = 0) => {
    const a = go(n, delay);
    fade(a, () => move(x, y + 21 * (1 - a), fn));
  };
  function title(label, x, y, w, s = 40, ink = C.muted) {
    txt(label, x, y, s, ink, 'bold', 'left', w);
  }
  function note(str, x, y, w, size = 50, col = C.light, face = 'bold') {
    return wrap(str, x, y, w, size, col, face, size * 1.14);
  }
  function frame(src, x, y, w, h, top = 0.5, ax = 0.5) {
    windowed(x, y, w, h, 16, () => photo(src, x, y, w, h, 'cover', ax, top));
    box(x, y, w, h, 16, null, '#ffffff2e');
  }
  function paper(x, y, w, h, fn, background = C.paper) {
    box(x, y, w, h, 18, background, null);
    move(x, y, fn);
  }
  function segment(x, y, w, u, fill = C.cyan) {
    box(x, y, w, 8, 4, C.line);
    box(x, y, w * clamp(u), 8, 4, fill);
  }
  function list(x, y, w, items, current = i, space = 100, height = 76, from = 0) {
    items.forEach((v, j) => {
      let [name, desc, mark] = v;
      const a = go(from, 0.042 * j),
        lit = current === j,
        prev = current > j;
      fade(a, () =>
        move(x + 16 * (1 - a), y + space * j, () => {
          const color = lit ? C.cyan : prev ? C.light : C.muted;
          if (j > 0) line(0, -5, w, -5, C.line);
          if (mark) icon(mark, 32, height * 0.5, 46, color);
          else txt(two(j + 1), 0, height * 0.5 + 10, 29, color, 'mono');
          if (desc) {
            txt(name, 83, height * 0.5 - 6, 36, color, 'bold', 'left', w - 151);
            txt(desc, 83, height * 0.5 + 31, 28, lit ? C.light : C.muted, 'regular', 'left', w - 108);
          } else txt(name, 82, height * 0.5 + 12, 39, color, 'bold', 'left', w - 130);
          if (lit) icon('arrow', w - 20, height * 0.5, 37, C.cyan);
          if (prev) tick(w - 20, height * 0.5, 1, C.green);
        }),
      );
    });
  }
  function quote(x, y, w, person, text, light = false) {
    txt(person, x, y, 29, light ? C.pencil : C.muted, 'mono', 'left', w);
    note(text, x, y + 80, w, 56, light ? C.ink : C.light, 'display');
  }
  function seat(x, y, w, role, copy, ic, l = 0) {
    const a = go(l);
    fade(a, () =>
      move(x, y + 18 * (1 - a), () => {
        disk(42, 43, 43, i === l ? C.cyan : C.slate);
        icon(ic, 42, 43, 51, i === l ? C.ink : C.cyan);
        txt(role, 113, 38, 38, C.light, 'bold', 'left', w - 113);
        txt(copy, 113, 84, 33, C.muted, 'regular', 'left', w - 113);
      }),
    );
  }
  function strip(x, y, w, names, current, delay = 0.04) {
    const count = names.length;
    for (let j = 0; j < count; j++) {
      const [a, b] = names[j];
      const l = w / count,
        active = j === current;
      const appear = go(0, j * delay);
      fade(appear, () =>
        move(x + l * j, y + 18 * (1 - appear), () => {
          if (j > 0) line(0, 0, 0, 127, C.line);
          txt(a, 27, 42, 31, active ? C.cyan : C.muted, 'mono', 'left', l - 54);
          txt(b, 27, 110, 56, active ? C.light : '#adc2cf', 'bold', 'left', l - 54);
        }),
      );
    }
  }
  function phone(x, y, w, fn) {
    const h = 550;
    box(x - 6, y - 6, w + 12, h + 12, 47, '#465966', '#7c8b98', 2);
    box(x, y, w, h, 44, C.ink);
    box(x + 9, y + 9, w - 18, h - 18, 38, C.paper);
    box(x + w / 2 - 51, y + 19, 102, 18, 9, C.ink);
    box(x + w / 2 - 64, y + h - 24, 128, 6, 3, C.ink);
    windowed(x + 10, y + 44, w - 20, h - 82, 0, () => move(x, y, fn));
  }
  function lineTo(x, y, a, b, pct, col = C.cyan) {
    line(x, y, a, b, C.line, 3, [10, 11]);
    line(x, y, mix(x, a, pct), mix(y, b, pct), col, 5);
    disk(mix(x, a, pct), mix(y, b, pct), 7, col);
  }
  function refPhoto(x, y, w, h, url = textSource()) {
    frame(url, x, y, w, h, url === shot.still ? 0 : 0.5, url === shot.still ? 0.13 : 0.5);
    box(x + 14, y + h - 61, Math.min(w - 32, d.measure(shot.name, 25, 'bold') + 38), 45, 9, '#06101cec');
    txt(shot.name, x + 32, y + h - 31, 25, C.light, 'bold', 'left', w - 64);
  }
  function textSource() {
    return '/district/backdrops/' + shot.project + '.webp';
  }
  function intro() {
    const real = md === 0 && i === 3;
    const picture = real
      ? '/equipo/fundadores/foto.jpeg'
      : md === 0 && i === 2
        ? '/district/colegio-santo-tomas.webp'
        : md === 2 && i === 1
          ? shot.still
          : background(p);
    const name = real ? 'Puebla de la Calzada' : shot.name;
    const pos = real ? 0.31 : picture === shot.still ? 0.08 : 0.5;
    const zoom = 1 + 0.031 * u;
    windowed(0, 3, 830, 552, 18, () =>
      photo(picture, -12, -12, 852 * zoom, 580 * zoom, 'cover', picture === shot.still ? 0.08 : 0.5, pos),
    );
    box(19, 487, Math.min(792, d.measure(name, 28, 'bold') + 42), 49, 8, '#080e16ed');
    txt(name, 39, 521, 28, C.light, 'bold', 'left', 745);
    const n =
      md === 0 && i === 1
        ? 'clock'
        : md === 1
          ? 'sms'
          : md === 2
            ? 'tag'
            : md === 3
              ? 'car'
              : md === 4
                ? 'file'
                : md === 5
                  ? 'calendar'
                  : 'phone';
    move(916, 15, () => {
      disk(42, 45, 43, C.slate);
      icon(n, 42, 45, 48, C.cyan);
      txt(
        ['PRIMERA TOMA', 'MENSAJE ENTRANTE', 'MOSTRADOR', 'PRUEBA EN MÓVIL', 'PROPUESTA', 'OFICINA'][md],
        114,
        58,
        31,
        C.cyan,
        'mono',
      );
      fade(now, () =>
        move(0, 28 * (1 - now), () => {
          const lines = wrap(heads[md][i], 0, 192, 793, 71, C.light, 'display', 74);
          note(body[md][i], 0, 209 + lines * 74, 767, 45, C.muted, 'regular');
        }),
      );
      segment(1, 518, 760, (i + u) / shot.takes.length);
    });
    if (md === 2 && i === 0) click(531, 375, t - 2.67);
    if (md === 0 && i === 0)
      for (let k = 0; k < 3; k++) {
        const v = (p.t * 0.481 + k / 3) % 1;
        fade(1 - v, () => ring(958, 60, 46 + v * 34, -PI / 2 - 0.6, 1.1, 4, C.cyan));
      }
  }
  function family() {
    if (k === 1) {
      const notes = [
        '«La página se ha quedado antigua».',
        '«¿Por qué llamó la última familia?»',
        '«No encontraba la fecha de solicitud».',
        '«Miré en infantil desde el móvil».',
        '«¿Quién actualiza ese plazo?»',
      ];
      const channels = ['Dirección', 'Tú', 'Dirección', 'Familia', 'Tú'];
      paper(0, 0, 847, 555, () => {
        const elapsed = since(i);
        icon('phone', 65, 60, 49, C.ink);
        txt('Entrevista', 112, 74, 37, C.ink, 'bold');
        txt(
          '0' + Math.floor(p.localSeconds / 60) + ' ∶ ' + two(Math.floor(p.localSeconds % 60)),
          778,
          73,
          28,
          C.pencil,
          'mono',
          'right',
        );
        line(41, 106, 800, 106, '#a5acac');
        fade(now, () =>
          move(49, 190 + (1 - now) * 21, () => quote(0, 0, 719, channels[i], notes[i], true)),
        );
        for (let n = 0; n < 68; n++) {
          const a = clamp((d.sound[p.frame - Math.floor((68 - n) * 0.45)] ?? 0) * 5.5);
          const h = elapsed >= 0 ? 4 + (6 + 39 * a) * Math.pow(sin((PI * n) / 68), 0.7) : 3;
          line(52 + n * 10.83, 476 - h, 52 + n * 10.83, 476 + h, n / 68 < u ? '#0c6872' : '#aabbb7', 6);
        }
      });
      title('Notas de la llamada', 933, 76, 745, 50, C.light);
      const choices = [
        ['Quién', 'Una familia', 'person'],
        ['Desde dónde', 'El teléfono móvil', 'screen'],
        ['Qué busca', 'El plazo de infantil', 'calendar'],
      ];
      choices.forEach(([q, a, b], j) => {
        const show = go([1, 2, 2][j], [1, 0.53, 2][j]);
        line(933, 122 + j * 135, 1720, 122 + j * 135, C.line);
        icon(b, 974, 189 + j * 135, 49, show ? C.cyan : C.pencil);
        txt(q, 1033, 202 + j * 135, 36, C.muted, 'bold', 'left', 232);
        fade(1 - show, () => txt('Por preguntar', 1300, 201 + j * 135, 30, C.pencil, 'mono'));
        fade(show, () => txt(a, 1300, 202 + j * 135, 36, C.light, 'bold', 'left', 409));
      });
    } else if (k === 2) {
      const current = i === 0 ? 0 : i === 1 ? 1 : i === 2 ? 2 : 3;
      phone(108, 5, 367, () => {
        txt('Admisión', 40, 109, 45, C.ink, 'heavy');
        frame(bg, 36, 137, 295, 148);
        const rows = ['Infantil', 'Admisión', 'Plazo'];
        rows.forEach((s, j) => {
          box(37, 303 + j * 66, 294, 57, 9, j + 1 === current ? C.navy : '#d8e6e5');
          txt(s, 49, 342 + j * 66, 30, j + 1 === current ? C.light : C.ink, 'bold');
          icon('arrow', 306, 332 + j * 66, 26, j + 1 === current ? C.light : C.pencil);
        });
        if (i) click(266, 332 + (current - 1) * 66, t - 0.982);
      });
      if (i === 0) refPhoto(579, 5, 1118, 552, shot.still);
      else {
        const stages = ['Infantil', 'Admisión', '¿Qué curso?'];
        for (let j = 0; j < 3; j++) {
          const a = go(j + 1);
          const x = 690 + 381 * j;
          if (j > 0) lineTo(x - 302, 146, x - 79, 146, a);
          disk(x, 146, 69, C.slate, a ? C.cyan : C.line, 4);
          icon(['person', 'file', 'calendar'][j], x, 146, 76, a ? C.cyan : C.pencil);
          txt(stages[j], x, 284, 44, a ? C.light : C.muted, 'bold', 'center', 358);
        }
        line(597, 341, 1690, 341, C.line);
        pop(1, 600, 406, () =>
          note(
            [
              '',
              'Pide que encuentre el plazo sin dar pistas.',
              '¿En qué pantalla ha dudado?',
              'Localiza el documento que lleva al curso anterior.',
              'Comprueba la fecha y el contacto del centro.',
            ][i],
            0,
            0,
            1064,
            53,
            i === 3 ? C.gold : C.light,
          ),
        );
      }
    } else if (k === 3) {
      refPhoto(0, 4, 843, 544, i === 1 ? shot.still : bg);
      title('La consulta de la pareja', 913, 71, 773, 45, C.light);
      list(
        914,
        116,
        801,
        [
          ['Tipo de trabajo', 'Reforma de vivienda', 'building'],
          ['Obra de referencia', 'Roche 03', 'file'],
          ['Próximo paso', 'Pedir una cita', 'calendar'],
        ],
        minIndex(i, 2),
        114,
        97,
      );
      pop(3, 918, 519, () => txt('¿Qué dato querrías recibir?', 0, 0, 42, C.cyan, 'bold', 'left', 783));
    } else {
      const items = [
        ['Quién entra', 'Una pareja', 'person'],
        ['Qué quiere', 'Pedir una cita', 'calendar'],
        ['Cómo se comprueba', 'Llega la referencia de la obra', 'check'],
      ];
      if (i < 3) {
        frame(bg, 0, 4, 751, 539);
        const labels = ['El encargo', 'Quién interviene', 'La próxima revisión'];
        title(labels[i], 829, 72, 811, 51, C.light);
        const detail = [
          [
            ['Contacto', 'Desde el móvil'],
            ['Obra', 'Roche 03'],
            ['Objetivo', 'Solicitar una cita'],
          ],
          [
            ['Recepción', 'Atender la consulta'],
            ['Dirección', 'Aprobar la inversión'],
            ['Estudio', 'Preparar la reunión'],
          ],
          [
            ['Calendario', 'Fecha que condiciona el trabajo'],
            ['Presupuesto', 'Margen previsto'],
            ['Revisión', 'Tarea que probaremos juntos'],
          ],
        ];
        list(834, 146, 862, detail[i], Math.min(2, Math.floor(u * 3)), 128, 107);
      } else {
        for (let j = 0; j < 3; j++) {
          const x = j * 580;
          const [q, a, ic] = items[j];
          if (j) line(x - 25, 46, x - 25, 536, C.line);
          txt('0' + (j + 1), x + 27, 98, 45, C.muted, 'mono');
          icon(ic, x + 425, 92, 81, C.cyan);
          title(q, x + 27, 256, 498, 40, C.muted);
          const v = ease((u - 0.24 - j * 0.2) * 9);
          fade(v, () => note(a, x + 27, 355 + (1 - v) * 19, 484, 52, C.light));
          segment(x + 25, 506, 472, v);
        }
      }
    }
  }
  function minIndex(a, b) {
    return Math.min(a, b);
  }
  return {
    intro,
    family,
    seat,
    pop,
    tag,
    refPhoto,
    strip,
    phone,
    list,
    segment,
    frame,
    quote,
    paper,
    note,
    title,
    lineTo,
    go,
    grid,
  };
}
function drawCase(d, p) {
  const base = variants(d, p);
  if (p.k === 0) return base.intro();
  if (p.md === 0) return base.family();
  const scene = require('./lessons.cjs');
  return scene.lesson(d, p, base);
}
module.exports = { drawCase };
