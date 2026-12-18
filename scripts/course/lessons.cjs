/* eslint-disable @typescript-eslint/no-require-imports -- Offline Node graphics toolkit. */
const { C, clamp, smooth, two, PI, TWO, sin, cos } = require('./kit.cjs');

function lesson(d, p, b) {
  const { txt, line, move, fade, box, disk, icon, tag, tick, click, ring, grid } = d;
  const { index: i, md, k, local: t, u, bg, shot, since } = p;
  const { go, pop, refPhoto, strip, list, segment, frame, quote, paper, note, title, lineTo } = b;
  const now = go(i, -0.21, 0.85);
  const ink = C.ink,
    muted = C.muted,
    sky = C.cyan,
    white = C.light;
  const print = (s, x, y, w, font = 36, color = ink, face = 'bold') =>
    txt(s, x, y, font, color, face, 'left', w);
  const caption = (s, x, y, w, col = muted) => txt(s, x, y, 28, col, 'mono', 'left', w);
  const image = '/estudio/';
  const appear = (x, y, fn) => fade(now, () => move(x, y + 21 * (1 - now), fn));
  const wave = (x, y, w, n = 58, fg = sky, base = C.line) => {
    for (let j = 0; j < n; j++) {
      const a = clamp((d.sound[p.frame - Math.floor((n - j) * 0.46)] ?? 0) * 5.5);
      const h = 4 + (7 + 46 * a) * Math.pow(sin((PI * j) / n), 0.7);
      line(x + (j * w) / n, y - h, x + (j * w) / n, y + h, j / n <= u ? fg : base, w / (n * 1.65));
    }
  };
  const log = (x, y, w, items, ink = C.ink) => {
    for (const [j, item] of items.entries()) {
      const [a, b, n = j] = item;
      const v = go(n, 0.08 * j);
      move(x, y + j * (items.length === 4 ? 75 : 92), () => {
        if (j) line(0, -48, w, -48, '#bcc7cd');
        caption(a, 0, 0, w * 0.39, C.pencil);
        fade(v, () => print(b, w * 0.402, 14 * (1 - v), w * 0.598, 37, ink));
      });
    }
  };
  const receipt = (x, w, subject, lines, mark, stage, stageColor = C.navy) => {
    paper(x, 4, w, 551, () => {
      icon(mark, 59, 61, 44, C.pencil);
      print(subject, 103, 75, w - 150, 41);
      line(41, 111, w - 41, 111, C.pencil);
      log(43, lines.length === 4 ? 177 : 185, w - 86, lines);
      box(39, 454, w - 78, 66, 8, stageColor);
      print(stage, 64, 498, w - 129, 31, C.light);
    });
  };
  const pill = (s, x, y, w, ic, lit, ok = false) => {
    const a = lit ? sky : ok ? C.green : C.muted;
    disk(x + 42, y + 42, 42, lit ? sky : C.slate, a, 2);
    icon(ic, x + 42, y + 42, 49, lit ? ink : a);
    print(s, x + 112, y + 56, w - 124, 41, a);
  };
  const spot = (x, y, mark, status = 0) => {
    const col = [muted, sky, C.green, C.gold, C.red][status];
    disk(x, y, 57, status ? C.navy : C.slate, col, 3);
    icon(mark, x, y, 61, col);
  };
  const hero = (headline, desc, mark, x = 930, y = 8, w = 750) => {
    if (mark) {
      icon(mark, x + 28, y + 41, 61, sky);
      line(x + 99, y + 41, x + w, y + 41, C.line);
    }
    appear(x, mark ? y + 145 : y + 79, () => {
      const count = note(headline, 0, 0, w, 64, white, 'display');
      note(desc, 0, count * 73 + 19, w, 42, muted, 'regular');
    });
  };
  if (md === 1) {
    if (k === 1) {
      const sentences = [
        '«Nos escribiste por los presupuestos. ¿Te viene bien hablar un minuto?»',
        '«Estoy en una obra. ¿Me llamas al terminar?»',
        '«Me decías que pierdes tiempo antes de preparar la visita».',
        '«¿Qué tuviste que preguntar después?»',
        '«Siempre tengo que pedir la localidad».',
      ];
      paper(0, 0, 875, 554, () => {
        icon('phone', 64, 61, 52, ink);
        print('En línea', 114, 75, 425, 40);
        caption('00 ∶ ' + two(Math.floor(p.localSeconds)), 664, 70, 188, C.pencil);
        line(41, 113, 827, 113, '#9babb0');
        appear(44, 179, () =>
          quote(0, 0, 784, i === 1 || i === 4 ? 'Instalador' : 'Tú', sentences[i], true),
        );
        wave(50, 475, 789, 68, '#085d6b', '#a5b8be');
      });
      list(
        945,
        19,
        760,
        [
          ['Motivo', 'La solicitud de ayer', 'sms'],
          ['Disponibilidad', 'Elige la hora el instalador', 'clock'],
          ['Retomar el hilo', 'La preparación de la visita', 'clockBack'],
          ['Una pregunta', 'Lo que le faltó saber', 'lens'],
          ['Una pausa', 'Escucha toda la respuesta', 'person'],
        ],
        i,
        108,
        88,
      );
    }
    if (k === 2) {
      const details = [
        ['«Necesito un toldo»', 'Faltan la localidad y el tipo de trabajo.'],
        ['12 de 30', 'Hubo que volver a llamar para saber dónde era el trabajo.'],
        ['4 de cada 10', 'Hemos medido el trabajo extra. Las ventas perdidas siguen siendo una incógnita.'],
        ['12 × 7 min', '84 minutos de aclaraciones en una semana.'],
        ['¿Ha bajado la cifra?', 'Compara otra semana con el mismo criterio.'],
      ];
      if (i < 4) {
        title('Solicitudes de la semana', 2, 59, 812, 45, white);
        const perc = go(1, 0.22, 1.8);
        for (let j = 0; j < 30; j++) {
          const x = 45 + (j % 10) * 83,
            y = 160 + Math.floor(j / 10) * 110;
          const v = go(0, 0.019 * j);
          const show = go(1, 0.025 * j, 1.3);
          const on = j % 10 < 4;
          fade(v, () =>
            move(
              x,
              y,
              () => {
                disk(0, 0, 32, C.slate, muted);
                if (on) fade(show, () => disk(0, 0, 32, C.gold));
                icon(on && show > 0.5 ? 'phone' : 'sms', 0, 0, 33, on && show > 0.5 ? ink : white);
              },
              0.57 + 0.43 * v,
            ),
          );
        }
        if (i >= 2)
          for (let j = 0; j < 3; j++) box(3, 115 + 110 * j, 333 * go(2, 0.18 * j), 90, 45, null, C.gold, 3);
        disk(21, 508, 13, i ? C.gold : muted);
        print(i ? 'Llamada adicional' : 'Mensaje recibido', 55, 518, 584, 34, i ? C.gold : muted);
        if (i > 0) txt(Math.round(12 * perc) + ' / 30', 822, 518, 34, white, 'mono', 'right');
      } else {
        receipt(
          0,
          831,
          'Nueva solicitud',
          [
            ['Localidad', 'Montijo', 4],
            ['Trabajo', 'Instalación', 4],
            ['Medidas', 'Opcionales', 4],
          ],
          'sms',
          'Solicitar una visita',
        );
      }
      line(883, 18, 883, 540, C.line);
      hero(...details[i], ['sms', 'phone', 'lens', 'clock', 'check'][i], 951, 16, 738);
    }
    if (k === 3) {
      refPhoto(0, 2, 740, 413, i === 1 ? shot.still : bg);
      caption('CONSULTA INDUSTRIAL', 0, 474, 718, sky);
      print(i === 0 ? '¿Quién participa?' : 'Una referencia del catálogo', 0, 538, 750, 44, white);
      const sub = [
        ['Ventas', 'Identifica la consulta', 'sms'],
        ['Equipo técnico', 'Valora las medidas', 'pen'],
        ['Dirección', 'Aprueba el cambio', 'check'],
      ];
      if (i === 2) {
        sub[0][1] = '¿Qué necesitas para responder?';
        sub[1][1] = '¿Qué medidas hay que revisar?';
        sub[2][1] = '¿Quién firma la propuesta?';
      }
      for (let j = 0; j < 3; j++) {
        const y = j * 145 + 52;
        if (j < 2) lineTo(867, y + 53, 867, y + 94, go(i, 0.73 + j * 0.63));
        const show = go(0, 0.35 * j);
        fade(show, () => {
          spot(867, y, sub[j][2], i === 2 ? 1 : 0);
          print(sub[j][0], 964, y - 4, 685, 44, white);
          print(sub[j][1], 964, y + 41, 718, 35, muted, 'regular');
        });
      }
      pop(3, 814, 457, () => pill('Mantener el envío al almacén', 0, 0, 910, 'shop', true));
    }
    if (k === 4) {
      const step = Math.min(3, i);
      if (i < 4) {
        receipt(
          0,
          862,
          'Seguimiento comercial',
          [
            ['Cuándo', 'Martes', 0],
            ['Encargo', 'Enviar dos ejemplos', 0],
            ['Respuesta', 'La dará el cliente', 1],
            ['Recordatorio', i === 3 ? 'Cancelado' : 'Solo el envío', 2],
          ],
          'calendar',
          [
            'Preparar correo',
            'Esperar tras el envío',
            'Tarea de envío completada',
            'Sin avisos pendientes',
          ][step],
          i === 3 ? '#8a392c' : C.navy,
        );
        list(
          954,
          0,
          741,
          [
            ['Tú', 'El martes te envío los ejemplos.', 'mail'],
            ['Cliente', 'Te escribiré cuando los revise.', 'person'],
            ['Equipo', 'Registrar el acuerdo.', 'file'],
            ['Si pide que no le escribas', 'Cancelar los avisos.', 'x'],
          ],
          step,
          140,
          109,
        );
      } else {
        refPhoto(0, 0, 870, 551);
        hero(
          '¿Qué dejas por escrito?',
          'Elige el siguiente mensaje y la nota que verá tu equipo.',
          'pen',
          955,
          12,
        );
      }
    }
  }

  if (md === 2) {
    if (k === 1) {
      const n = Math.min(i, 1);
      if (i < 2) {
        frame(image + '120-mark-ii.webp', 0, 2, 683, 429);
        caption('MODELO   /   120 MARK II', 0, 487, 620, muted);
        print('Ref. 967861903', 0, 550, 630, 56, white);
        lineTo(691, 215, 836, 215, go(0, 0.35));
        disk(846, 215, 12, C.cyan);
        lineTo(846, 215, 846, 72, go(0, 0.85));
        lineTo(846, 215, 846, 387, go(1));
        for (let j = 0; j < 2; j++) {
          const y = j ? 387 : 72;
          fade(j === n ? 1 : 0.58, () => {
            lineTo(846, y, 925, y, go(j, j ? 0.21 : 1.04));
            spot(995, y, j ? 'cart' : 'sms', n === j ? 1 : 0);
            print(j ? 'Comprar online' : 'Consultar al taller', 1092, y + 15, 602, 53, white);
            note(
              j ? 'Precio, existencias y envío confirmados.' : 'Hay que comprobar qué pieza encaja.',
              964,
              y + 120,
              713,
              39,
              muted,
              'regular',
            );
          });
        }
      } else {
        receipt(
          0,
          746,
          'Almacén',
          [
            ['Modelo', '120 Mark II', 2],
            ['Unidades', u > 0.42 || i === 3 ? '0 en tienda' : '1 en tienda', 2],
            ['Canal', 'Mostrador', 2],
          ],
          'shop',
          'Sincronización pendiente',
          '#85412f',
        );
        const active = i === 3;
        lineTo(746, 258, 923, 258, active ? 0.54 : go(2, 0.2, 1.31));
        if (active) spot(840, 258, 'lens', 3);
        hero(
          active ? '¿Qué programa usa el almacén?' : '¿Quién actualiza la última unidad?',
          active
            ? 'Anota la versión del programa, el contacto técnico y qué datos se necesitan.'
            : 'Comprueba qué ve quien compra online cuando se vende en el mostrador.',
          'screen',
          972,
          12,
          712,
        );
      }
    }
    if (k === 2) {
      if (i === 1) {
        refPhoto(0, 0, 668, 550);
        for (let j = 0; j < 2; j++)
          pop(
            1,
            740,
            j * 270 + 5,
            () => {
              icon('lens', 34, 55, 49, sky);
              line(89, 55, 936, 55, C.line);
              print(
                j ? '«Receta de naranja»' : '«Proveedor de fruta para restaurantes»',
                9,
                151,
                953,
                50,
                white,
              );
              caption(
                j ? 'QUIERE PREPARAR UN PLATO' : 'BUSCA UN PROVEEDOR',
                9,
                218,
                864,
                j ? muted : C.green,
              );
            },
            0.8 * j,
          );
      } else if (i === 4) {
        refPhoto(0, 2, 842, 550, shot.still);
        title('La ficha del proveedor', 921, 65, 737, 51, white);
        list(
          925,
          138,
          760,
          [
            ['Qué puedo pedir', 'Formatos disponibles', 'tag'],
            ['Dónde lo recibo', 'Zona de reparto', 'map'],
            ['Cómo lo consulto', 'Pedir disponibilidad', 'sms'],
          ],
          2,
          132,
          105,
        );
      } else {
        const series = [
          ['Apariciones', 800, 'eye'],
          ['Clics', 40, 'pointer'],
          ['Consultas', 2, 'sms'],
        ];
        for (let j = 0; j < 3; j++) {
          const x = 184 + 656 * j;
          const a = go(0, j * 1.1, 1.43);
          fade(a, () => {
            spot(x, 91, series[j][2], 1);
            txt(String(Math.round(series[j][1] * a)), x, 289, 122, white, 'display', 'center');
            txt(series[j][0], x, 362, 40, muted, 'bold', 'center');
          });
          if (j < 2) {
            lineTo(x + 71, 91, x + 585, 91, go(0, j * 1.1 + 0.44, 0.9));
            if (i >= 2)
              pop(
                2,
                x + 329,
                263,
                () => {
                  disk(0, -29, 101, C.navy, sky, 3);
                  ring(0, -29, 100, -PI * 0.5, TWO * 0.05 * go(2, 0.75 * j), 13, C.green);
                  txt('5 %', 0, -8, 58, C.green, 'bold', 'center');
                },
                j * 1.76,
              );
          }
        }
        line(4, 419, 1705, 419, C.line);
        if (i === 0) print('Ejemplo de una búsqueda de proveedor de fruta', 2, 517, 1680, 45, white);
        if (i === 2)
          strip(
            0,
            441,
            1697,
            [
              ['Interés en el resultado', '40 ÷ 800'],
              ['En la página', '2 ÷ 40'],
            ],
            u < 0.51 ? 0 : 1,
          );
        if (i === 3)
          for (let j = 0; j < 2; j++) {
            icon('arrow', 31 + j * 860, 502, 39, C.cyan);
            print(
              j ? 'De la visita a la consulta' : 'Del resultado al clic',
              81 + j * 860,
              517,
              733,
              45,
              white,
            );
          }
      }
    }
    if (k === 3) {
      if (i === 0 || i === 3) {
        refPhoto(0, 2, 837, 550, i === 3 ? shot.still : bg);
        title(i ? 'Sistema de reservas' : 'Antes de responder', 927, 64, 773, 49, white);
        list(
          928,
          128,
          757,
          i
            ? [
                ['Dónde se guardan las plazas', 'Programa y versión', 'screen'],
                ['Quién puede verlas', 'Permisos de lectura', 'eye'],
                ['Cuándo cambian', 'Frecuencia de actualización', 'clock'],
              ]
            : [
                ['Información pública', 'La ficha de la actividad', 'file'],
                ['Quién la revisa', 'Responsable del centro', 'person'],
                ['Vigencia', 'Fecha de la última revisión', 'calendar'],
              ],
          Math.min(2, Math.floor(u * 3.1)),
          134,
          112,
        );
      } else {
        for (let j = 0; j < 2; j++) {
          const on = i === 4 || i === j + 1;
          fade(on ? 1 : 0.36, () =>
            move(j * 901, 0, () => {
              box(1, 0, 800, 550, 19, C.charcoal, C.line);
              spot(89, 101, j ? 'calendar' : 'file', j ? 3 : 2);
              caption(j ? 'AGENDA PRIVADA' : 'FICHA PUBLICADA', 179, 109, 593, j ? C.gold : C.green);
              note(
                j ? '¿Hay plaza el sábado?' : '¿Qué tenemos que llevar?',
                35,
                238,
                713,
                54,
                white,
                'display',
              );
              line(39, 373, 752, 373, C.line);
              if (i >= j + 1)
                pop(
                  j + 1,
                  36,
                  416,
                  () => {
                    icon(j ? 'person' : 'check', 29, 41, 52, j ? C.gold : C.green);
                    note(
                      j ? 'Pásalo al equipo de reservas.' : 'Comparte la lista revisada.',
                      83,
                      35,
                      642,
                      38,
                      muted,
                      'regular',
                    );
                  },
                  0.93,
                );
            }),
          );
        }
      }
    }
    if (k === 4) {
      const extra = go(2, 0.4, 1.5) * (1 - go(4, 2, 1.1));
      const price = go(1, 0.15, 1.41);
      for (let j = 0; j < 2; j++)
        move(j * 871 + 8, 12, () => {
          const total = Math.round((j ? 60 : 800) * price + (j ? 20 : 0) * extra);
          line(0, 0, 797, 0, j ? sky : C.green, 4);
          icon(j ? 'calendar' : 'pen', 32, 77, 51, j ? sky : C.green);
          print(j ? 'Cada mes' : 'Al comenzar', 92, 92, 670, 48, white);
          caption(j ? 'Alojamiento y mantenimiento' : 'Creación', 5, 164, 791, muted);
          if (j && extra > 0.01)
            fade(extra, () => {
              caption('Tienda online', 4, 234, 365, sky);
              txt('+ 20 €', 767, 234, 38, sky, 'mono', 'right');
            });
          txt(i ? total + ' €' : '—', -3, 387, 134, white, 'display');
          caption(j ? 'CUOTA MENSUAL' : 'PAGO ÚNICO', 3, 450, 735, j ? sky : C.green);
        });
      line(0, 489, 1681, 489, C.line);
      print(
        [
          'Importes del ejemplo, sin IVA.',
          'Valida la tarifa antes de ofrecerla.',
          '60 € + 20 € al mes, sin IVA.',
          'Conexiones a medida pendientes de valoración.',
          '¿Qué cambia si quitas la tienda?',
        ][i],
        2,
        547,
        1662,
        41,
        i === 3 ? C.gold : white,
      );
    }
  }

  if (md === 3) {
    // The two floor plans match the references A-04 and D-03 of the living-room demo.
    function plan(x, y, w, j, hint) {
      move(
        x,
        y,
        () => {
          const shell = '#d3e6ee',
            bg = '#0e2e43';
          box(0, 0, 785, 408, 16, bg);
          grid(3, 3, 778, 400, '#ffffff14', 28);
          const gap = j ? 107 : 74;
          const l = 766 - gap;
          const drawWall = (x, y, X, Y, weight = 4) => line(x, y, X, Y, shell, weight);
          box(29, 25, l - 29, 345, 0, null, shell, 6);
          const dx = (l - 30) / 3;
          for (let n = 0; n < 3; n++) {
            const left = 30 + dx * n;
            if (n > 0) drawWall(left, 27, left, 174);
            drawWall(left, 175, left + dx - 50, 175);
            ring(left + dx - 50, 175, 46, -PI / 2, PI / 2, 1.3, shell);
            drawWall(left + dx - 50, 175, left + dx - 50, 129, 1.3);
            box(left + 13, 42, 76, 108, 3, '#214359', shell, 2);
            box(left + 19, 50, 62, 20, 3, null, shell, 1.7);
            line(left + 28, 25, left + 108, 25, C.cyan, 6);
            const v = go(1, n * 0.37 + 0.28);
            if (hint)
              fade(v, () => {
                disk(left + dx * 0.703, 79, 31, sky);
                txt(n + 1, left + dx * 0.703, 92, 35, ink, 'bold', 'center');
              });
          }
          drawWall(168, 222, 168, 370);
          drawWall(168, 222, 82, 222);
          box(48, 244, 99, 31, 6, null, shell, 3);
          disk(71, 327, 18, null, shell, 1.7);
          box(437, 267, 166, 63, 11, null, shell, 2);
          box(442, 310, 155, 15, 3, null, shell, 2);
          box(475, 218, 87, 29, 6, null, shell, 2);
          disk(284, 287, 51, null, shell, 3);
          for (let z = 0; z < 5; z++)
            disk(284 + 66 * sin((z * TWO) / 5), 287 + 66 * cos((z * TWO) / 5), 10, null, shell, 1.7);
          if (j) for (let z = 0; z < 9; z++) drawWall(363, 212 + 15 * z, 412, 212 + 15 * z, 2);
          const glow = go(2, 0.52 * j);
          box(l, 26, 749 - l, 346, 0, '#2b5362', shell, 2);
          fade(glow, () => box(l, 26, 749 - l, 346, 0, '#6fedaf40', C.green, 4));
          if (j)
            for (let z = 0; z < 4; z++) {
              const a = l + 45,
                h = 70 + 83 * z;
              disk(a, h, 32, '#214939', C.green, 1.3);
              disk(a - 3, h, 21, null, C.green, 1.6);
              line(a - 9, h - 7, a + 9, h + 8, C.green, 2);
            }
          else for (let r = 1; r < 22; r++) line(l + 1, r * 15 + 36, 747, r * 15 + 18, C.muted, 1);
          line(l - 1, 264, l - 1, 357, sky, 6);
          if (i === 2) click(l + 34, 230, t - 0.93 - j * 1.35);
        },
        w / 785,
      );
    }
    function compareCars() {
      for (let j = 0; j < 2; j++) {
        const x = 430 * j;
        frame(image + (j ? 'ford-kuga' : 't-roc') + '.webp', x, 2, 407, 340, 0.54);
        print(j ? 'Kuga' : 'T-Roc', x + 2, 403, 391, 45, white);
        caption(j ? 'RS-86' : 'RS-41', x + 3, 458, 405, sky);
        segment(x + 3, 515, 370, go(0, j * 1.25, 1.6));
      }
    }
    if (k === 1) {
      if (i === 4) {
        refPhoto(0, 0, 800, 550, image + 'q-cinco.webp');
        hero(
          '¿Qué puedes enseñar?',
          'Los planos son ficticios. Abre Quality Homes para ver una promoción real.',
          'building',
          896,
          9,
          795,
        );
      } else {
        for (let j = 0; j < 2; j++) {
          const x = 872 * j,
            v = go(0, j * 0.426);
          fade(v, () =>
            move(x, 17 * (1 - v), () => {
              if (i === 0) frame(image + (j ? 'ford-kuga' : 't-roc') + '.webp', 0, 4, 801, 380);
              fade(i === 0 ? go(0, 2.4 + 0.22 * j, 1.38) : 1, () => plan(0, 0, 794, j, i > 0));
              print(j ? 'Dúplex' : 'Ático', 0, 483, 362, 49, white);
              caption(j ? 'D-03' : 'A-04', 2, 539, 211, sky);
              if (i === 2 || i === 3)
                pop(2, 435, 450, () =>
                  pill(j ? 'Jardín' : 'Terraza', 0, 0, 350, j ? 'pin' : 'building', true),
                );
              if (i === 3) pop(3, 150, 487, () => tag('Por la tarde', 0, 0, ink, C.gold));
            }),
          );
        }
        line(831, 22, 831, 541, C.line);
      }
    }
    if (k === 2) {
      const uTurn = smooth((since(0) - 0.51) / 1.57) - smooth((since(4) - 1) / 1.55);
      const turn = cos(PI * uTurn);
      const w = 825;
      move(418, 278, () => {
        d.ctx.scale(Math.max(0.004, Math.abs(turn)), 1);
        d.ctx.transform(1, -sin(PI * uTurn) * 0.082, 0, 1, 0, 0);
        move(-w / 2, -275, () => {
          if (turn > 0) {
            plan(0, 0, 797, 0, true);
            print('A-04', 0, 508, 481, 57, white);
            print('D-03', 423, 508, 358, 57, white);
          } else {
            receipt(
              0,
              w,
              'Nueva solicitud',
              [
                ['Vivienda 1', 'A-04 · Ático', 0],
                ['Vivienda 2', 'D-03 · Dúplex', 0],
                ['Horario', 'Por la tarde', 0],
              ],
              'mail',
              i < 2 ? 'Preferencia recibida' : 'Falta confirmar la hora',
              i < 2 ? C.navy : '#803d2e',
            );
          }
        });
      });
      const parts = [
        ['La pantalla del agente', 'Lee lo que llega cuando la familia termina de elegir.', 'person'],
        [
          'Dos pisos y una franja',
          'Antes de llamar, prepara las fichas y revisa quién puede enseñarlas.',
          'file',
        ],
        [
          'La hora sigue pendiente',
          'La familia prefiere la tarde. Comprueba la agenda antes de ofrecer una hora.',
          'clock',
        ],
        [
          '¿Dónde llega la consulta?',
          'Anota el programa que usan y la persona que puede validar la conexión.',
          'screen',
        ],
        [
          'Cambia una vivienda',
          'Es un ensayo. Todavía no se ha enviado nada ni se ha reservado una visita.',
          'clockBack',
        ],
      ];
      hero(...parts[i], 918, 5, 779);
      segment(919, 517, 753, (i + u) / 5);
    }
    if (k === 3) {
      for (let j = 0; j < 2; j++) {
        const x = j * 448;
        frame(image + (j ? 'vera' : 'duna') + '.webp', x, 0, 415, 551, j ? 0.39 : 0.49);
        box(x + 15, 444, 385, 94, 10, '#07111ef5');
        caption(j ? 'JD-04' : 'JD-01', x + 38, 480, 328, muted);
        print(j ? 'Vera · M' : 'Duna · S', x + 36, 523, 327, 37, white);
        if (i > 0) pop(1, x + 350, 54, () => tick(0, 0, go(1, j * 0.69), C.green), j * 0.69);
      }
      title('JDC Gallery', 937, 71, 739, 58, white);
      list(
        944,
        120,
        751,
        [
          ['Color y talla', 'Antes de entrar al probador', 'tag'],
          ['Dos referencias', 'JD-01 y JD-04', 'file'],
          ['Visita en tienda', '¿Cuándo vendrás?', 'clock'],
          ['Apartar las prendas', 'Comprobar existencias', 'shop'],
        ],
        i,
        110,
        88,
      );
    }
    if (k === 4) {
      compareCars();
      if (i === 0 || i === 1) {
        hero(
          i ? 'Espera a que lo intente' : '«Quiero probarlos el jueves»',
          i
            ? 'Si se detiene, pregúntale qué esperaba encontrar ahí.'
            : 'Pide que elija dos coches y te explique qué va a recibir el vendedor.',
          i ? 'eye' : 'person',
          925,
          14,
          764,
        );
        if (i === 1) {
          const x = 613 + 61 * sin(t * 2),
            y = 254 + 45 * cos(t * 0.85);
          disk(x, y, 29, '#14283dbe');
          icon('pointer', x, y, 33, sky);
        }
      } else {
        receipt(
          929,
          761,
          'Preparar prueba',
          [
            ['Referencias', 'RS-41 y RS-86', 2],
            ['Franja', 'Tarde', 2],
            ['Día', i === 2 ? 'Sin seleccionar' : 'Falta el selector', 2],
          ],
          'car',
          i === 2 ? 'El jueves queda pendiente' : 'Revisar el calendario con ventas',
          i === 2 ? '#803d2e' : C.navy,
        );
      }
    }
  }

  if (md === 4) {
    if (k === 1) {
      if (i === 0 || i === 3) {
        // Forty independent units, each dot is one unique SKU in the worked example.
        for (let j = 0; j < 40; j++) {
          const x = 18 + 104 * (j % 10),
            y = 8 + 118 * Math.floor(j / 10);
          const show = go(0, j * 0.029);
          const selected = j < 10 && i === 3;
          fade(show * (i < 3 || selected ? 1 : 0.38), () => {
            box(x, y, 90, 90, 9, selected ? C.navy : C.charcoal, selected ? sky : C.line);
            for (let n = 0; n < 4; n++) {
              const v = go(0, 1.43 + j * 0.016 + n * 0.58, 0.64);
              disk(x + 26 + (n % 2) * 38, y + 26 + Math.floor(n / 2) * 38, 11, C.slate);
              disk(
                x + 26 + (n % 2) * 38,
                y + 26 + Math.floor(n / 2) * 38,
                11 * v,
                [sky, C.gold, C.green, C.red][n],
              );
            }
          });
        }
        caption(i === 0 ? 'UNA CASILLA POR MODELO' : 'PRIMER LOTE DE DIEZ MODELOS', 19, 527, 977, sky);
        line(1082, 15, 1082, 533, C.line);
        const total = i === 0 ? 40 : 10;
        title(total + ' × 4', 1141, 110, 501, 71, muted);
        txt(
          String(Math.round(total * 4 * go(i, i === 0 ? 1.39 : 0, 2.52))),
          1134,
          302,
          157,
          white,
          'display',
        );
        title('variantes', 1148, 375, 527, 52, sky);
        if (i === 3) pop(3, 1141, 494, () => print('30 modelos para después', 0, 0, 532, 39, white), 1.55);
      } else if (i === 1) {
        refPhoto(0, 0, 761, 551);
        title('Una ficha por variante', 858, 75, 825, 52, white);
        const fields = [
          ['Referencia', 'MM-14-G', 'tag'],
          ['Imagen', 'Foto de la versión gris', 'eye'],
          ['Precio', 'Tarifa vigente', 'file'],
          ['Existencias', 'Unidades disponibles', 'shop'],
        ];
        list(859, 132, 817, fields, Math.min(3, Math.floor(u * 4.4)), 105, 86);
      } else if (i === 2) {
        for (let j = 0; j < 2; j++)
          pop(
            2,
            27 + j * 874,
            10,
            () => {
              spot(58, 71, j ? 'clockBack' : 'cart', 1);
              print(j ? 'Cada mes' : 'Al comenzar', 163, 90, 657, 57, white);
              line(0, 192, 761, 192, C.line);
              note(
                j
                  ? 'Alojamiento y mantenimiento de la tienda.'
                  : 'Preparar las fichas y cargar el catálogo.',
                0,
                285,
                731,
                54,
                muted,
                'regular',
              );
              caption(j ? 'TRABAJO RECURRENTE' : 'TRABAJO INICIAL', 0, 505, 748, sky);
            },
            j * 1.1,
          );
      } else {
        receipt(
          0,
          829,
          'Revisión de alcance',
          [
            ['Modelos', '10 en el primer lote', 4],
            ['Información', '40 variantes', 4],
            ['Formato', 'Por confirmar', 4],
          ],
          'file',
          'Preguntar al equipo',
        );
        hero(
          '¿Qué cambia de verdad?',
          'Calcula qué parte se ahorra y qué trabajo sigue siendo necesario antes de dar otro precio.',
          'clock',
          915,
          0,
          769,
        );
      }
    }
    if (k === 2) {
      if (i === 0 || i === 1) {
        refPhoto(0, 2, 821, 550, image + 'agora-montijo.webp');
        paper(894, 4, 794, 550, () => {
          box(0, 0, 794, 118, 17, C.cyan);
          icon('calendar', 68, 58, 50, ink);
          print('Viernes', 129, 75, 615, 46);
          appear(43, 177, () =>
            quote(
              0,
              0,
              687,
              i ? 'Dirección' : 'Mensaje de la autoescuela',
              i
                ? '«Queremos probar la consulta desde el móvil».'
                : '«Necesitamos la página para el viernes».',
              true,
            ),
          );
          line(42, 451, 749, 451, '#bec9cf');
          print(i ? 'Una prueba para la reunión' : '¿Qué debe poder hacerse?', 44, 516, 697, 39, C.pencil);
        });
      } else if (i === 2) {
        const columns = [
          ['Vista previa', 'Una consulta simulada de un permiso.', 'screen'],
          ['Web publicada', 'Dominio, textos y revisión de formularios.', 'eye'],
          ['Área privada', 'Cuentas, permisos y documentación.', 'person'],
        ];
        for (let j = 0; j < 3; j++) {
          const [name, copy, ic] = columns[j];
          if (j > 0) line(565 * j, 7, 565 * j, 547, C.line);
          pop(
            2,
            566 * j + 21,
            15,
            () => {
              spot(64, 68, ic, j === 0 ? 2 : 0);
              print(name, 0, 242, 504, 53, white);
              note(copy, 0, 338, 478, 42, muted, 'regular');
              caption(j ? 'POR VALORAR' : 'PARA LA REUNIÓN', 0, 507, 511, j ? C.gold : C.green);
            },
            j * 0.82,
          );
        }
      } else {
        receipt(
          0,
          809,
          'La próxima llamada',
          [
            ['Contenido', 'Textos y permisos', 3],
            ['Revisión', 'Dirección', 3],
            ['Equipo', 'Ver disponibilidad', 3],
          ],
          'phone',
          i === 4 ? 'Acordar hora para responder' : 'Viabilidad pendiente',
        );
        hero(
          i === 3 ? '¿Se puede llegar al viernes?' : '¿Qué puedes confirmar hoy?',
          i === 3
            ? 'Comprueba el material disponible y quién puede dar el visto bueno.'
            : 'Una hora para contestar sobre la viabilidad. La publicación sigue pendiente.',
          'clock',
          896,
          8,
          801,
        );
      }
    }
    if (k === 3) {
      const n = Math.min(i, 3);
      const revised = n === 3;
      paper(0, 0, 845, 555, () => {
        const v = since(3);
        icon('file', 69, 55, 50, C.pencil);
        print('Autoescuela Ágora', 113, 73, 468, 40);
        const str = revised ? 'v.02' : 'v.01';
        tag(str, 645, 27, ink, revised ? C.green : '#bde4ed');
        line(38, 112, 809, 112, C.pencil);
        const l = [
          'Pantalla de permisos',
          'Consulta simulada',
          'Publicación',
          'Acceso de alumnos',
          'Matrícula online',
        ];
        for (let j = 0; j < l.length; j++)
          pop(
            j < 2 ? 0 : j < 4 ? 1 : 2,
            40,
            161 + j * 81,
            () => {
              const ok = j < 2;
              icon(ok ? 'check' : j === 4 ? 'plus' : 'x', 21, -8, 40, ok ? '#006453' : C.pencil);
              print(l[j], 64, 4, 516, 37, ink);
              txt(
                ok ? 'Incluido' : j === 4 ? 'Revisar' : 'Aplazado',
                762,
                0,
                27,
                ok ? '#006453' : '#78381c',
                'mono',
                'right',
              );
            },
            (j % 2) * 0.34,
          );
        if (revised) click(715, 50, v);
      });
      const parts = [
        [
          'Reunión del viernes',
          'La prueba se hace desde el móvil. Todo lo que se vea debe estar descrito.',
          'calendar',
        ],
        [
          'Para valorar el acceso',
          'Pide un ejemplo de los documentos y quién podrá consultarlos.',
          'person',
        ],
        [
          'Un cambio de alcance',
          'Añadir la matrícula puede modificar el precio, los textos y la fecha.',
          'pen',
        ],
        [
          '¿Qué versión aceptó?',
          'Deja constancia de la versión, la persona y la fecha de aceptación.',
          'file',
        ],
      ];
      hero(...parts[i], 926, 0, 770);
    }
    if (k === 4) {
      if (i < 2) {
        refPhoto(0, 2, 792, 551);
        hero(
          i ? 'Falta la decisión' : '«Me gusta la idea»',
          i
            ? 'Revisa la propuesta concreta y los requisitos de inicio.'
            : '¿Qué tiene que pasar antes de reservar tiempo del equipo?',
          i ? 'file' : 'sms',
          892,
          11,
          804,
        );
      } else if (i === 2) {
        ['Interés', 'Aceptación', 'Pago', 'Arranque'].forEach((a, j) => {
          const x = 192 + 434 * j;
          if (j < 3) lineTo(x + 66, 153, x + 369, 153, go(2, 0.27 + j * 0.65));
          pop(
            2,
            x,
            153,
            () => {
              spot(0, 0, ['sms', 'pen', 'file', 'bolt'][j], j ? 0 : 2);
              txt(a, 0, 172, 46, white, 'bold', 'center');
              txt(
                ['Una respuesta', 'Una versión', 'El justificante', 'La fecha'][j],
                0,
                234,
                34,
                muted,
                'regular',
                'center',
              );
            },
            j * 0.65,
          );
        });
        print('¿Quién valida cada paso?', 14, 528, 1684, 49, sky);
      } else {
        receipt(
          0,
          811,
          'Primer lote',
          [
            ['Modelos', '10 patinetes', 3],
            ['Por preparar', 'Archivo y fotos', 3],
            ['Responsable', 'La tienda', 3],
          ],
          'cart',
          'Concretar la revisión',
        );
        hero(
          i === 3 ? 'Deja una cifra visible' : '¿Y si cambia el pedido?',
          i === 3
            ? 'Anota qué falta, quién lo aporta y en qué fecha lo vais a comprobar.'
            : 'Separa lo que puedes confirmar de lo que necesita una nueva valoración.',
          'file',
          916,
          17,
          771,
        );
      }
    }
  }

  if (md === 5) {
    if (k === 1) {
      if (i === 0) {
        refPhoto(0, 0, 782, 551);
        hero(
          '«Nos viene mejor el viernes por la tarde»',
          'Han solicitado un cambio. La persona que lleva la agenda todavía no ha respondido.',
          'sms',
          864,
          0,
          844,
        );
      } else {
        receipt(
          0,
          814,
          'Solicitud de visita',
          [
            ['Propuesta', 'Viernes, por la tarde', 1],
            ['Validación', 'Equipo de visitas', 2],
            ['Oficina', 'Centro', 3],
            ['Pisos', 'Ref. 184 y 205', 3],
          ],
          'building',
          i === 1 ? 'Cambio solicitado' : 'Falta confirmar la hora',
        );
        const agenda = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
        caption('Agenda de visitas', 913, 58, 760, sky);
        for (let j = 0; j < 7; j++) {
          const x = 965 + 105 * j,
            lit = j === 4;
          txt(agenda[j], x, 149, 32, lit ? sky : muted, 'mono', 'center');
          const a = go(1, 0.17 * j);
          fade(a, () => {
            box(x - 45, 175 + 25 * (1 - a), 90, 116, 14, lit ? '#473629' : C.slate, lit ? C.gold : null);
            if (lit) txt('?', x, 252, 57, C.gold, 'bold', 'center');
            else if (j < 4) icon('check', x, 235, 42, muted);
            else line(x - 11, 232, x + 11, 232, C.muted, 3);
          });
        }
        if (i === 2) click(1410, 277, go(2, 0.8, 0.93));
        appear(915, 400, () => {
          print(
            ['', 'Una preferencia', '¿Quién confirma la hora?', 'Dos pisos, una oficina'][i],
            0,
            0,
            749,
            48,
            white,
          );
          note(
            [
              '',
              'Conserva las palabras del cliente.',
              'Comprueba la agenda antes de organizar el viaje.',
              'Identifica las visitas sin copiar información innecesaria.',
            ][i],
            0,
            67,
            759,
            37,
            muted,
            'regular',
          );
        });
      }
    }
    if (k === 2) {
      const delayed = i === 3;
      if (!i) {
        paper(0, 4, 816, 549, () => {
          icon('pen', 75, 73, 53, C.pencil);
          caption('Apunte de la llamada', 129, 84, 591, C.pencil);
          line(47, 136, 763, 136, C.pencil);
          quote(48, 198, 708, 'Próxima tarea', '«Hablar con el estudio la semana que viene».', true);
          line(56, 449, 525, 449, C.pencil, 5);
          icon('clock', 713, 465, 60, C.pencil);
        });
        hero(
          '¿Podrías hacerlo mañana?',
          'Faltan una persona responsable y un resultado que podamos comprobar.',
          'person',
          920,
          25,
          774,
        );
      } else {
        receipt(
          0,
          828,
          'Estudio de arquitectura',
          [
            ['Responsable', 'Marta', 1],
            ['Envía', 'Dos viviendas', 1],
            ['Canal', 'Correo del estudio', 1],
            ['Cuándo', delayed ? 'Miércoles' : 'Martes', 1],
          ],
          'mail',
          delayed ? 'Cambio de fecha pedido por el estudio' : 'Una única tarea abierta',
        );
        spot(980, 75, 'person', 2);
        lineTo(1058, 75, 1494, 75, go(1, 0.5, 1.1));
        spot(1570, 75, 'building', i >= 2 ? 1 : 0);
        if (i >= 2) lineTo(1491, 120, 1056, 120, go(2, 0.45, 1.18));
        appear(924, 243, () => {
          const h = ['', 'Enviar ejemplos', 'Recibir la elección', 'Mover el aviso'][i];
          print(h, 0, 0, 780, 57, white);
          note(
            [
              '',
              'El martes, Marta envía por correo dos ejemplos de viviendas.',
              'El estudio indica cuál quiere revisar en la reunión.',
              'Registra el motivo del cambio y comprueba que solo haya una tarea.',
            ][i],
            0,
            89,
            760,
            43,
            muted,
            'regular',
          );
        });
      }
    }
    if (k === 3) {
      if (i < 2) {
        refPhoto(0, 2, 815, 548);
        if (!i)
          hero(
            'Un paseo por la granja',
            'En cada parada, el visitante escanea un código con su móvil y abre la ficha de ese lugar.',
            'map',
            911,
            5,
            788,
          );
        else {
          title('Documento de entrega', 907, 63, 793, 47, white);
          list(
            910,
            118,
            771,
            [
              ['Versión', '¿Qué documento aprobaron?', 'file'],
              ['Recorrido', '¿Qué paradas entran?', 'pin'],
              ['Textos y fotos', '¿Quién los aporta?', 'eye'],
              ['Revisión', '¿Quién da el visto bueno?', 'person'],
            ],
            Math.min(3, Math.floor(u * 5)),
            106,
            87,
            1,
          );
        }
      } else if (i === 2) {
        const pass = go(2, 2.1, 1.0);
        for (let j = 0; j < 3; j++) {
          const x = 263 + 599 * j;
          if (j < 2) lineTo(x + 101, 156, x + 491, 156, go(2, 0.52 + j * 1.14, 1.05));
          pop(
            2,
            x,
            156,
            () => {
              disk(0, 0, 85, C.slate, j === 2 ? C.green : sky, 3);
              icon(['pin', 'phone', 'check'][j], 0, 0, 89, j === 2 ? C.green : sky);
              txt(['Parada 1', 'Escanear', 'Abrir la ficha'][j], 0, 192, 50, white, 'bold', 'center', 480);
              txt(
                ['Código impreso', 'Móvil del visitante', 'Parada 1'][j],
                0,
                261,
                40,
                muted,
                'regular',
                'center',
              );
            },
            j * 1.09,
          );
        }
        segment(8, 513, 1712, pass, C.green);
      } else {
        receipt(
          0,
          823,
          'Recorrido aprobado',
          [
            ['Parada', '1 · El huerto', 3],
            ['Material', 'Ficha y fotografía', 3],
            ['Revisión', 'Equipo de la granja', 3],
            ['Prueba', 'Escanear en el móvil', 3],
          ],
          'map',
          'Sin claves ni datos de pago',
        );
        if (i === 3)
          hero(
            '¿Necesitamos acceso?',
            'Pregunta al responsable técnico qué canal debéis utilizar para compartirlo.',
            'eyeOff',
            913,
            0,
            785,
          );
        else
          hero(
            'La prueba del relevo',
            '«Si solo tuvieras esta ficha, ¿qué harías mañana a primera hora?»',
            'person',
            912,
            0,
            782,
          );
      }
    }
    if (k === 4) {
      if (i === 0) {
        refPhoto(0, 0, 812, 550);
        hero(
          'Ensaya una llamada completa',
          'Desde la primera pregunta al cliente hasta el mensaje que dejas a tu compañero.',
          'phone',
          905,
          5,
          799,
        );
      } else if (i < 4) {
        const blocks = ['Preguntas', 'Conversación'];
        [0, 1].forEach((side) => {
          const active = side + 1 === i;
          const x = side * 885;
          pop(side + 1, x, 0, () => {
            paper(
              0,
              2,
              837,
              547,
              () => {
                const f = active ? C.ink : white,
                  sub = active ? C.pencil : muted;
                icon(side ? 'sms' : 'file', 69, 69, 55, sub);
                print(blocks[side], 124, 86, 634, 47, f);
                line(45, 133, 790, 133, sub);
                if (!side)
                  for (let j = 0; j < 24; j++) {
                    const a = go(1, 0.05 * j, 0.25);
                    box(
                      49 + (j % 6) * 126,
                      159 + Math.floor(j / 6) * 41,
                      104,
                      27,
                      6,
                      j < 17 && a > 0.66 ? (active ? '#127659' : C.green) : active ? '#bfced1' : C.line,
                    );
                  }
                else
                  for (let j = 0; j < 5; j++) {
                    const a = go(2, 0.2 * j, 0.54);
                    const x = 98 + j * 157;
                    if (j < 4) line(x + 58, 231, x + 98, 231, sub, 3);
                    disk(x, 229, 50, active ? C.navy : C.line);
                    fade(a, () => txt(String(j + 1), x, 246, 42, white, 'bold', 'center'));
                  }
                print(side ? '8 de 10 puntos' : '17 de 24 aciertos', 47, 411, 736, 56, f);
                print(
                  side ? '5 decisiones y ningún error crítico' : '4 preguntas por clase',
                  47,
                  489,
                  740,
                  36,
                  sub,
                  'regular',
                );
              },
              active ? C.paper : C.slate,
            );
          });
        });
        if (i === 1)
          hero(
            'Cuatro por clase',
            'Marca las que quieras repasar antes de entregar.',
            'file',
            935,
            11,
            721,
          );
        if (i === 3) {
          line(40, 542, 797, 542, sky, 6);
          line(930, 542, 1680, 542, sky, 6);
        }
      } else {
        refPhoto(0, 0, 790, 551);
        hero(
          'Elige una decisión',
          'Vuelve a leer la última frase del cliente. ¿Cómo le responderías ahora en voz alta?',
          'sms',
          893,
          0,
          802,
        );
      }
    }
  }
}
module.exports = { lesson };
