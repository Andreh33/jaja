import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  caja,
  filtro,
  inventario,
  lecturaWeb,
  libres,
  medidas,
  obrador,
  orden,
  pueblos,
  taller,
  terminal,
  type Accion,
  type Caja,
  type Movimiento,
  type Obrador,
  type Operacion,
  type Orden,
} from '../src/lib/ventas/pruebas';

test('La reparación pregunta por el instalador antes de recoger datos y respeta el área', () => {
  assert.equal(filtro(null).paso, 'motivo');
  assert.equal(filtro({ tipo: 'Avería' }).paso, 'autor');
  assert.equal(filtro({ tipo: 'Avería', montaje: 'Por comprobar' }).paso, 'revisar');
  assert.equal(
    filtro({ tipo: 'Avería', montaje: 'Ajeno', zona: 'Montijo', problema: 'Hay una fuga' }).paso,
    'fuera',
  );
  assert.equal(filtro({ tipo: 'Avería', montaje: 'Propio' }).paso, 'zona');
  assert.equal(filtro({ tipo: 'Obra nueva' }).paso, 'zona');
  assert.equal(filtro({ tipo: 'Obra nueva', zona: 'Otra localidad', sistema: 'Goteo' }).paso, 'cobertura');
  assert.equal(
    filtro({ tipo: 'Avería', zona: 'Otra localidad', montaje: 'Propio', problema: 'Hay una fuga' }).paso,
    'cobertura',
  );
});

test('Ambos recorridos incluyen la localidad admitida y su propio detalle en el borrador', () => {
  for (const zona of pueblos.slice(0, 3)) {
    assert.equal(filtro({ tipo: 'Avería', zona, montaje: 'Propio' }).paso, 'problema');
    assert.equal(filtro({ tipo: 'Obra nueva', zona }).paso, 'sistema');
    const obra = filtro({ tipo: 'Obra nueva', zona, sistema: 'Goteo' });
    const averia = filtro({ tipo: 'Avería', montaje: 'Propio', problema: 'Hay una fuga', zona });
    for (const salida of [obra, averia]) {
      assert.equal(salida.paso, 'listo');
      assert.ok(salida.texto.includes(zona));
    }
    assert.match(obra.texto, /goteo/);
    assert.match(averia.texto, /fuga/);
    assert.match(averia.texto, /instalasteis/);
  }
});

test('Los tarros sueltos pueden limitar las cestas por encina y por flores', () => {
  const porEncina = inventario(obrador, { tipo: 'vender', tarro: 'encina' });
  assert.deepEqual(libres(obrador), { encina: 3, flores: 10, cajas: 20, disponibles: 3 });
  assert.equal(libres(porEncina).disponibles, 2);
  let porFlores = obrador;
  for (let i = 1; i <= 11; i++) {
    porFlores = inventario(porFlores, { tipo: 'vender', tarro: 'flores' });
    assert.equal(libres(porFlores).disponibles, Math.max(0, Math.min(3, Math.floor((10 - i) / 2))));
  }
  assert.equal(libres(porFlores).flores, 0);
  assert.strictEqual(inventario(porFlores, { tipo: 'reservar', entrega: 'Envío' }), porFlores);
});

test('El aviso se aplica una sola vez incluso si llega cuando hay otra reserva', () => {
  const retenida = inventario(obrador, { tipo: 'reservar', entrega: 'Envío' });
  assert.deepEqual(libres(retenida), { encina: 2, flores: 8, cajas: 19, disponibles: 2 });
  assert.strictEqual(inventario(retenida, { tipo: 'reservar', entrega: 'Recogida' }), retenida);
  const rechazo = { tipo: 'respuesta', resultado: 'Rechazado', id: 1 } as const;
  const libre = inventario(retenida, rechazo);
  assert.deepEqual(libres(libre), libres(obrador));
  assert.strictEqual(inventario(libre, rechazo), libre);
  const otra = inventario(libre, { tipo: 'reservar', entrega: 'Recogida' });
  assert.strictEqual(inventario(otra, rechazo), otra);
  const pago = { tipo: 'respuesta', resultado: 'Aceptado', id: 2 } as const;
  const pagada = inventario(otra, pago);
  assert.strictEqual(inventario(pagada, pago), pagada);
  assert.deepEqual(libres(pagada), libres(otra));
  assert.deepEqual(pagada.pagados, [{ id: 2, entrega: 'Recogida' }]);
  const devuelta = inventario(pagada, { tipo: 'devolver', id: 2 });
  assert.deepEqual(libres(devuelta), libres(obrador));
  assert.strictEqual(inventario(devuelta, { tipo: 'devolver', id: 2 }), devuelta);
  assert.strictEqual(inventario(devuelta, pago), devuelta);
});

test('Una reserva impide que se venda el último tarro en mostrador y conserva el saldo', () => {
  let actual = inventario(obrador, { tipo: 'reservar', entrega: 'Envío' });
  for (let i = 0; i < 5; i++) actual = inventario(actual, { tipo: 'vender', tarro: 'encina' });
  assert.deepEqual(libres(actual), { encina: 0, flores: 8, cajas: 19, disponibles: 0 });
  actual = inventario(actual, { tipo: 'respuesta', id: 1, resultado: 'Rechazado' });
  assert.deepEqual(libres(actual), { encina: 1, flores: 10, cajas: 20, disponibles: 1 });
});

test('Los movimientos mezclados no generan existencias negativas ni pedidos duplicados', () => {
  const validar = (o: Obrador, pasos: number) => {
    const stock = libres(o);
    assert.ok(Object.values(stock).every((x) => Number.isSafeInteger(x) && x >= 0));
    const ids = o.pagados.map((p) => p.id);
    if (o.reserva) ids.push(o.reserva.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(stock.encina + o.sueltos.encina + ids.length, 3);
    assert.equal(stock.flores + o.sueltos.flores + ids.length * 2, 10);
    assert.equal(stock.cajas + ids.length, 20);
    if (!pasos) return;
    const opciones: Movimiento[] = [
      { tipo: 'vender', tarro: 'encina' },
      { tipo: 'vender', tarro: 'flores' },
      { tipo: 'reservar', entrega: 'Recogida' },
      { tipo: 'respuesta', id: o.siguiente - 1, resultado: 'Sin confirmación' },
      { tipo: 'respuesta', id: o.siguiente - 1, resultado: 'Aceptado' },
      { tipo: 'respuesta', id: o.siguiente - 1, resultado: 'Rechazado' },
      { tipo: 'devolver', id: o.pagados[0]?.id ?? 0 },
    ];
    for (const accion of opciones) {
      const siguiente = inventario(o, accion);
      if (siguiente !== o) validar(siguiente, pasos - 1);
    }
  };
  validar(obrador, 7);
});

test('Con fichero diario la web solo consulta y recibe el agotado al cierre', () => {
  assert.equal(lecturaWeb(caja), 'Bajo consulta');
  assert.strictEqual(terminal(caja, { tipo: 'reservar', canal: 'Web' }), caja);
  const reservada = terminal(caja, { tipo: 'reservar', canal: 'Caja' });
  const vendida = terminal(reservada, { tipo: 'respuesta', id: 1, resultado: 'Aceptado' });
  assert.equal(vendida.estado, 'Vendida');
  assert.equal(lecturaWeb(vendida), 'Bajo consulta');
  assert.equal(lecturaWeb(terminal(vendida, { tipo: 'cerrar' })), 'Agotada');
});

test('La última M solo admite un cobro, también si se pierde la señal o llega un aviso tarde', () => {
  const inicio = terminal(caja, { tipo: 'cambiar', conexion: 'En directo' });
  for (const canal of ['Caja', 'Web'] as const) {
    const retenida = terminal(inicio, { tipo: 'reservar', canal });
    const perdida = terminal(retenida, { tipo: 'respuesta', id: 1, resultado: 'Sin señal' });
    assert.equal(lecturaWeb(perdida), 'Retenida');
    const cobrada = terminal(perdida, { tipo: 'respuesta', id: 1, resultado: 'Aceptado' });
    assert.equal(lecturaWeb(cobrada), 'Agotada');
    for (const c of [retenida, perdida, cobrada]) {
      assert.strictEqual(terminal(c, { tipo: 'reservar', canal: 'Web' }), c);
      assert.strictEqual(terminal(c, { tipo: 'reservar', canal: 'Caja' }), c);
      assert.strictEqual(terminal(c, { tipo: 'cambiar', conexion: 'Al cierre' }), c);
    }
    assert.strictEqual(terminal(cobrada, { tipo: 'respuesta', id: 1, resultado: 'Rechazado' }), cobrada);
    const rechazada = terminal(perdida, { tipo: 'respuesta', id: 1, resultado: 'Rechazado' });
    assert.equal(lecturaWeb(rechazada), 'Disponible');
    const segunda = terminal(rechazada, { tipo: 'reservar', canal });
    assert.equal(segunda.intento, 2);
    assert.strictEqual(terminal(segunda, { tipo: 'respuesta', id: 1, resultado: 'Aceptado' }), segunda);
  }
});

test('El canal retardado nunca cobra online y cada confirmación parte de una reserva', () => {
  const revisar = (c: Caja, pasos: number) => {
    assert.ok(c.canal !== 'Web' || c.conexion === 'En directo');
    assert.equal(c.canal === null, c.estado === 'Libre');
    if (c.ficheroAgotado) assert.equal(c.estado, 'Vendida');
    if (!pasos) return;
    const acciones: Operacion[] = [
      { tipo: 'reservar', canal: 'Web' },
      { tipo: 'reservar', canal: 'Caja' },
      { tipo: 'cambiar', conexion: 'Al cierre' },
      { tipo: 'cambiar', conexion: 'En directo' },
      { tipo: 'cerrar' },
      { tipo: 'respuesta', id: c.intento, resultado: 'Aceptado' },
      { tipo: 'respuesta', id: c.intento, resultado: 'Rechazado' },
      { tipo: 'respuesta', id: c.intento, resultado: 'Sin señal' },
    ];
    for (const a of acciones) {
      const n = terminal(c, a);
      if (c.estado === 'Vendida') assert.equal(n.estado, 'Vendida');
      if (n.estado === 'Vendida' && c.estado !== 'Vendida')
        assert.ok(c.estado === 'Pendiente' || c.estado === 'Reservada');
      if (n.estado !== c.estado || n.conexion !== c.conexion || n.ficheroAgotado !== c.ficheroAgotado)
        revisar(n, pasos - 1);
    }
  };
  revisar(caja, 9);
});

test('Una autorización de oficina exige retirar el papel, recibir la nueva hoja y liberar después', () => {
  const secuencia: Accion[] = ['cambiar', 'aprobar', 'retirar', 'recibir', 'liberar'];
  const acciones: Accion[] = ['empezar', 'revisar', ...secuencia];
  let actual: Orden = orden;
  for (const a of secuencia) {
    for (const otra of acciones) {
      if (otra !== a && !(a === 'cambiar' && otra === 'empezar'))
        assert.strictEqual(taller(actual, otra), actual);
    }
    actual = taller(actual, a);
    const { primera, oficina, puesto, autorizada } = medidas(actual);
    assert.equal(primera, 1200);
    assert.equal(oficina, 1150);
    assert.equal(autorizada, a === 'liberar' ? 1150 : null);
    assert.equal(puesto, a === 'cambiar' || a === 'aprobar' ? 1200 : a === 'retirar' ? null : 1150);
  }
  assert.equal(actual.fase, 'Liberada');
  for (const otra of acciones) assert.strictEqual(taller(actual, otra), actual);
});

test('Si la pieza ha empezado hay que resolver la incidencia antes de aprobar', () => {
  const empezada = taller(orden, 'empezar');
  const pendiente = taller(empezada, 'cambiar');
  assert.equal(pendiente.fase, 'Incidencia');
  assert.equal(medidas(pendiente).autorizada, null);
  assert.strictEqual(taller(pendiente, 'aprobar'), pendiente);
  assert.strictEqual(taller(pendiente, 'liberar'), pendiente);
  const revisada = taller(pendiente, 'revisar');
  assert.equal(revisada.fase, 'Revisión');
  assert.equal(taller(revisada, 'aprobar').fase, 'Aprobada');
  assert.equal(revisada.empezada, true);
});

test('Una pérdida de respuesta no libera la cesta ni permite duplicar la reserva', () => {
  const primera = inventario(obrador, { tipo: 'reservar', entrega: 'Envío' });
  const corte = inventario(primera, { tipo: 'respuesta', id: 1, resultado: 'Sin confirmación' });
  assert.ok(corte.reserva?.pendiente);
  assert.deepEqual(libres(corte), libres(primera));
  assert.strictEqual(inventario(corte, { tipo: 'reservar', entrega: 'Recogida' }), corte);
  assert.strictEqual(inventario(corte, { tipo: 'respuesta', id: 1, resultado: 'Sin confirmación' }), corte);
  assert.deepEqual(
    libres(inventario(corte, { tipo: 'respuesta', id: 1, resultado: 'Rechazado' })),
    libres(obrador),
  );
  assert.deepEqual(
    libres(inventario(corte, { tipo: 'respuesta', id: 1, resultado: 'Aceptado' })),
    libres(primera),
  );
});

test('Si reaparece la hoja incorrecta, se repite la retirada y se confirma la medida nueva', () => {
  let actual = orden;
  for (const a of ['cambiar', 'aprobar', 'retirar', 'discrepancia'] as const) actual = taller(actual, a);
  assert.equal(actual.fase, 'Aprobada');
  assert.equal(medidas(actual).puesto, 1200);
  assert.equal(medidas(actual).oficina, 1150);
  assert.equal(medidas(actual).autorizada, null);
  assert.strictEqual(taller(actual, 'recibir'), actual);
  assert.strictEqual(taller(actual, 'liberar'), actual);
  for (const a of ['retirar', 'recibir', 'liberar'] as const) actual = taller(actual, a);
  assert.equal(medidas(actual).autorizada, 1150);
});
