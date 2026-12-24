// Los códigos se conservan al insertar frases nuevas. La cabina y los subtítulos comparten el mismo libreto.
export const puebloScenes = {
  grannyCrash: 'Abuela · destrozo',
  grannyPolice: 'Abuela · persecución',
  grannyNoise: 'Abuela · a deshoras',
  grannyGossip: 'Abuela · balcón',
  family: 'Vecino · apellidos',
  drunkTaxi: 'Borracho · confusión',
  drunkRide: 'Borracho · de camino',
  drunkExit: 'Borracho · despedida',
  taxiOffer: 'Taxi · parada',
  taxiDone: 'Taxi · llegada',
  market: 'Mercadillo · pregón',
  haggle: 'Mercadillo · regateo',
  bargain: 'Mercadillo · trato',
  refuse: 'Mercadillo · plantón',
  keysHide: 'Llaves · escondite',
  keysFound: 'Llaves · hallazgo',
  trunk: 'Maletero · dentro',
  trunkOut: 'Maletero · salida',
  wedding: 'Boda · propuesta',
  married: 'Boda · ceremonia',
  fridge: 'Nevera · lanzamiento',
  fridgeRecord: 'Nevera · récord',
  egg: 'Fachada · huevo',
  bellPrank: 'Timbre · carrera',
  radarDog: 'Perro · radar',
  followDog: 'Perro · de paseo',
  catPrank: 'Gato · travesura',
  cavyCar: 'Cobaya · piloto',
  petLook: 'Mascotas · desfile',
  meeting: 'Andrés · reunión',
  mask: 'Cristian · pasamontañas',
  chair: 'Iván · silla',
  call: 'Luis · llamada',
  dance: 'Equipo · baile',
  party: 'Patio · fiesta',
  complaint: 'Vecino · denuncia',
  karaoke: 'Karaoke · estribillo libre',
  decor: 'Visita · decoración',
  newsCrash: 'Informativo · obras',
  newsPolice: 'Informativo · patrulla',
  newsWedding: 'Informativo · sociedad',
  newsPet: 'Informativo · fauna',
  newsHome: 'Informativo · fiesta',
  newsTaxi: 'Informativo · transporte',
  newsGame: 'Informativo · deportes',
  newsPrank: 'Informativo · sucesos',
  newsMarket: 'Informativo · comercio',
} as const;
export type TownCue = keyof typeof puebloScenes;
export type Talk = (cue: TownCue, x?: number, z?: number, line?: string) => void;
type Row = [string, TownCue, string, string];
export const puebloLines: Row[] = [];
function scene(first: string, cue: TownCue, direction: string, ...lines: string[]) {
  const start = Number(first.slice(1));
  lines.forEach((text, i) =>
    puebloLines.push([first[0] + String(start + i).padStart(2, '0'), cue, text, direction]),
  );
}
scene(
  'Z01',
  'grannyCrash',
  'Desde el balcón, entre indignada y fascinada.',
  '¡Antonia, asómate, que están haciendo un solar!',
  '¡Eso estaba ahí esta mañana, te lo juro!',
  '¡El de la obra! ¡Que aquí vive gente!',
  '¡Y luego me multan a mí por sacudir la alfombra!',
);
scene(
  'Z05',
  'grannyPolice',
  'Baja la voz al final, como si no te oyeran.',
  '¡Ya va la Guardia detrás! Si es que se veía venir.',
  '¡Ese es el mismo de ayer, que lo conozco de espaldas!',
  'Cierra la cortina un poquito, que nos ve el guardia.',
  '¿Ves? Ya se lo dije yo a su madre.',
);
scene(
  'Z09',
  'grannyNoise',
  'Con sueño, grita hacia abajo.',
  '¡Que mañana hay gente que madruga!',
  '¡Os vais a ir a vuestra calle a dar la serenata!',
  '¡Me habéis despertado al canario!',
  'A estas horas yo ya llevaba dos panes hechos.',
);
scene(
  'Z13',
  'grannyGossip',
  'Confidencia a la vecina. Pausa antes del remate.',
  'Yo no me meto en ná. ¿Pero has visto con quién venía?',
  'A mí no me gusta hablar. Baja, que te lo cuento.',
  'Ha entrado sin bolsa y ha salido con tres. Tú verás.',
  'Que lo sé de buena tinta. Me lo ha dicho la del tercero.',
  'La persiana la tengo así por el sol, ¿eh?',
  'Ese coche se quedó anoche ahí. Y hasta ahí puedo leer.',
);
scene(
  'Z19',
  'family',
  'Curioso, muy cercano, espera respuesta.',
  'Perdona un momento. ¿Tú de quién eres?',
  'Anda, ven acá. ¿Tú de quién eres, criatura?',
  'Tú me suenas a mí de algo. ¿Tú de quién eres?',
);
scene(
  'Z22',
  'drunkTaxi',
  'Arrastra solo una vocal, muy convencido.',
  '¡Taxi! Al de siempre, que tú ya sabes.',
  '¿Libre? Porque yo estoy regular.',
  'Me llevas a casa, ¿no? Tú antes tenías otro coche.',
  '¡Pare, jefe! Que se me ha escapao la acera.',
);
scene(
  'Z26',
  'drunkRide',
  'De copiloto, intenta dar instrucciones.',
  'Gira donde estaba antes la farmacia.',
  'Para un segundo, que esa rotonda me conoce.',
  'No corras, que se me mueve el pueblo.',
  'Yo te voy diciendo. De momento se me ha olvidao.',
);
scene(
  'Z30',
  'drunkExit',
  'Muy agradecido, ya en la calle.',
  '¡Cinco estrellas, maestro! ¿Dónde se ponen?',
  'Gracias, jefe. La próxima te llevo yo andando.',
  'Es aquí. Bueno, se parece muchísimo.',
);
scene(
  'Z33',
  'taxiOffer',
  'Pasajera en la acera, pide una carrera.',
  '¿Me acerca? Que llevo una hora aquí.',
  '¿Me lleva, figura?',
  '¿Me hace el favor? Es que a pie se me hace de noche.',
);
scene(
  'Z36',
  'taxiDone',
  'Sonríe, sin prisas.',
  'Hemos llegao. Espere que coja el móvil.',
  'Aquí mismo, en la sombrita.',
  'La vuelta también la hago contigo.',
);
scene(
  'Z39',
  'market',
  'Pregón con ritmo de mercadillo.',
  '¡Que cierro ya! Llevo dos horas cerrando.',
  '¡Acércate, que mirar todavía es gratis!',
  '¡Me lo quitan de las manos y todavía no he abierto!',
);
scene(
  'Z42',
  'haggle',
  'Haz cuentas en voz baja.',
  'Hombre, por ser tú... algo podemos quitar.',
  'Hazme una oferta sin que se entere mi cuñado.',
  '¿Cuánto dices? Espérate, que me siente.',
);
scene(
  'Z45',
  'bargain',
  'Ríete, das la mano.',
  'Venga, hecho. Pero no se lo cuentes al de al lado.',
  'Llévatelo antes de que me arrepienta.',
  '¡Vaya arte tienes comprando!',
);
scene(
  'Z48',
  'refuse',
  'Finge sentirte ofendido.',
  '¡A ese precio te llevas la bolsa!',
  'Por eso te enseño una foto y vamos que chutamos.',
  'Me sale más a cuenta quedármelo.',
);
scene(
  'Z51',
  'keysHide',
  'En secreto, cómplice.',
  'Tú no has visto dónde las he puesto.',
  'A ver cómo arranca ahora.',
  'Ni una palabra, que viene.',
);
scene(
  'Z54',
  'keysFound',
  'Triunfal.',
  '¡Ya decía yo que aquí sonaba algo!',
  'Ahora voy a esconder yo las tuyas.',
);
scene(
  'Z56',
  'trunk',
  'Desde el maletero, voz algo tapada.',
  '¡Que estoy aquí atrás! ¡Suavito en los badenes!',
  'Oye, ¿esto tiene cinturón?',
  'Aquí atrás huele a melón.',
);
scene(
  'Z59',
  'trunkOut',
  'Respira aliviado.',
  '¡Tierra firme! La próxima voy delante.',
  'Tengo la marca del gato en la espalda.',
);
scene(
  'Z61',
  'wedding',
  'Propuesta improvisada en la plaza.',
  '¿Nos casamos? He aparcado en doble fila.',
  'Ya que estamos en el ayuntamiento... ¿qué me dices?',
  '¿Quieres compartir conmigo el garaje y la hipoteca?',
);
scene(
  'Z64',
  'married',
  'Oficiante muy solemne.',
  'Quedáis unidos hasta que se caiga el servidor.',
  '¡Vivan los novios! El arroz, de uno en uno.',
  'Se abre la sesión... del convite.',
);
scene(
  'Z67',
  'fridge',
  'Retransmisión deportiva.',
  '¡Va al cielo con el congelador abierto!',
  '¡Atención a la trayectoria del electrodoméstico!',
  '¡Y todavía le quedaban yogures dentro!',
);
scene(
  'Z70',
  'fridgeRecord',
  'Comentarista eufórico.',
  '¡Récord de lanzamiento de nevera!',
  '¡Señoras y señores, eso hay que medirlo dos veces!',
);
scene(
  'Z72',
  'egg',
  'Sorprendido, desde la ventana.',
  '¡El próximo me lo traes frito!',
  '¡Pero si acabamos de pintar!',
  '¡Como dé el sol ahí hacemos tortilla!',
);
scene(
  'Z75',
  'bellPrank',
  'Contestando al telefonillo.',
  '¿Quién es? ¿Otra vez corriendo?',
  '¡Que os estoy viendo por la mirilla!',
  '¡Como baje yo vais a ver!',
);
scene(
  'Z78',
  'radarDog',
  'Agente incrédulo.',
  'Central, el radar va corriendo y tiene cuatro patas.',
  '¡Suelta eso! ¡Que no es un palo!',
  'A ver cómo explico yo esto en el parte.',
);
scene(
  'Z81',
  'followDog',
  'Con cariño.',
  '¿Vienes conmigo? Venga, vamos.',
  'Menudo guardaespaldas me he echao.',
);
scene(
  'Z83',
  'catPrank',
  'Conteniendo la risa.',
  'Mírame. No lo tires... Lo ha tirado.',
  'Y encima me mira como si hubiese sido yo.',
);
scene(
  'Z85',
  'cavyCar',
  'Narrador de carreras.',
  '¡Se abrocha el cinturón la cobaya!',
  '¡Cuatro ruedas y medio kilo de piloto!',
);
scene(
  'Z87',
  'petLook',
  'En tono de pasarela.',
  'Da una vueltecita, que te veamos.',
  '¡Qué elegancia para estar por casa!',
);
scene(
  'Z89',
  'meeting',
  'Andrés, serio, como un lunes.',
  'Equipo, reunión urgente en mi salón.',
  'Venid un momento, que esto son cinco minutillos.',
  'Todos a mi casa. El que llegue último toma acta.',
);
scene(
  'Z92',
  'mask',
  'Cristian, enfadado, sal corriendo.',
  '¡El pasamontañas no se toca! ¡Ven aquí!',
  '¡Tú! ¡Las manos quietas, que te pillo!',
);
scene(
  'Z94',
  'chair',
  'Iván, completamente tranquilo.',
  'Menos mal que he traído la silla.',
  'Aquí mismito estoy yo en la gloria.',
  'El que quiera sitio que se traiga otra.',
);
scene(
  'Z97',
  'call',
  'Luis, inventa una excusa y aparta el teléfono.',
  '¿Sí? ¿Cómo que ahora? Perdona, me tengo que ir.',
  'Dime, jefe. Sí, sí, estoy saliendo.',
);
scene(
  'Y13',
  'dance',
  'Los cuatro a la vez, contando el paso.',
  '¡Uno, dos, tres... Latech!',
  '¡Los cuatro! ¡Y vuelta!',
);
scene(
  'Y15',
  'party',
  'Anfitrión en la puerta.',
  '¡Pasad al patio, que hay sitio!',
  'Que empiece la fiesta. Pero bajito, ¿eh?',
  'El hielo está en el congelador. Si no lo han tirao.',
);
scene(
  'Y18',
  'complaint',
  'Vecino hablando por teléfono a la policía.',
  'Buenas noches. Sí, otra vez los de la fiesta.',
  'Mande una patrulla al patio, que me bailan los cuadros.',
  '¿Es la policía? Que tengo el karaoke en la almohada.',
);
scene(
  'Y21',
  'karaoke',
  'Al micro, a tu ritmo y sin música. Deja un segundo al final.',
  '¡De Puebla a Montijo, que me escuche el vecino!',
  'Si canto bajito, ¿quién me invita al chiringuito?',
  'Tengo una silla, tengo un balcón, me falta el aire para el estribillón.',
  '¡Ay, mi nevera, quién te mandó a la carretera!',
  'Una vuelta en el patio, otra en el salón. ¡Ahora tú!',
  '¡La, la, Latech! ¡Que cante el de atrás!',
);
scene(
  'Y27',
  'decor',
  'Sorprendido con el resultado.',
  'Ese mueble antes no estaba ahí.',
  'Ahora sí que parece otra casa.',
);
scene(
  'Y29',
  'newsCrash',
  'Presentador serio. Mira la imagen.',
  'Las imágenes hablan por sí solas. El seguro sigue sin contestar.',
  'Última hora. Se buscan testigos y un buen albañil.',
  'Los vecinos hablan ya de un espacio mucho más abierto.',
);
scene(
  'Y32',
  'newsPolice',
  'Conexión con sucesos.',
  'Atención a estas imágenes de la persecución.',
  'La patrulla ha tenido una tarde bastante movida.',
);
scene(
  'Y34',
  'newsWedding',
  'Crónica social.',
  'Boda sorpresa en el ayuntamiento. Nadie traía arroz.',
  'La pareja del día ya ha dado el sí.',
);
scene(
  'Y36',
  'newsPet',
  'Documentalista natural.',
  'La fauna local vuelve a sorprender a los expertos.',
  'A continuación, las travesuras de nuestros pequeños vecinos.',
);
scene(
  'Y38',
  'newsHome',
  'En directo desde la calle.',
  'Nos llegan imágenes de la fiesta más comentada del barrio.',
  'En el patio hay ambiente. En el bloque, opiniones.',
);
scene(
  'Y40',
  'newsTaxi',
  'Locutor de tráfico.',
  'Y en movilidad, un viaje que dará que hablar.',
  'Repasamos las imágenes de la ruta del día.',
);
scene(
  'Y42',
  'newsGame',
  'Deportes, con emoción.',
  'Palabras mayores en el deporte local. Vean la repetición.',
  'Las imágenes de la jornada nos llegan en exclusiva.',
);
scene(
  'Y44',
  'newsPrank',
  'Sucesos, sin reírte.',
  'La redacción investiga una nueva trastada.',
  'Varios vecinos afirman que ya se lo veían venir.',
);
scene(
  'Y46',
  'newsMarket',
  'Economía, completamente serio.',
  'El mercadillo vuelve a marcar el ritmo de la economía local.',
  'La bolsa se mueve. La de la compra, concretamente.',
);
export const townIds = new Set(puebloLines.map(([id]) => id));
export const townGroup = (cue: string) =>
  cue in puebloScenes ? puebloScenes[cue as TownCue].split(' · ')[0] : '';
