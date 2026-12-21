/**
 * Run with `node --import tsx scripts/reflejo-showroom.mjs` from the project root.
 * For a new store, register its project, author its prints in the gallery below
 * and use matching zero-based exhibit() slots in city. Rerun after changing
 * panel dimensions. Ship the two atlases, their individual detail maps and sheet.json together.
 * The packer only reads local, approved project artwork. Never fetch hotlinks.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { projects } from '../src/lib/projects.ts';
import { buildCity } from '../src/components/reflejo/city/index.ts';

const directory = 'public/district/reflejo/showroom';
const folder = 'src/components/reflejo/showroom';
const campaigns = new Map(projects.map(p => [p.id, p]));
const installations = buildCity().parts.filter(p => p.showroom);
const ink = '#f6f1e4';
const dark = '#151619';
const logoPath = id => 'district/brands/' + id + '.webp';
const file = id => 'district/reflejo/estudio/' + id + '.webp';
const local = id => 'district/reflejo/showroom/' + id + '.webp';
const photo = id => 'district/backdrops/' + id + '.webp';
const studio = id => 'estudio/' + id + '.webp';
const detail = id => 'district/details/' + id + '.webp';
const site = id => campaigns.get(id).image.slice(1);
const series = (length, draw) => Array.from({length}, (_,i) => draw(i)).join('');
const label = (x,y,copy,size,fill=ink,weight=600,family='Arial',anchor='start',space=0) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${space}" fill="${fill}">${copy}</text>`;
const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rect = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const line = (d,stroke,w=2,fill='none') => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}"/>`;
const grid = (color='#ffffff',step=30) => `<g opacity=".12">` +
  series(1 + Math.ceil(800/step), i => line('M' + i*step + ' 0v480 M0 '+ i*step +'h800',color,1)) + '</g>';
const repeat = (x,y,n,angle,item) => series(n,i => `<g transform="translate(${x} ${y}) rotate(${i*angle})">${item(i)}</g>`);
const image = (path,box,clip,fit='cover') => ({path,box,clip,fit});
const logo = (id,x,y,w,h) => image(logoPath(id),[x,y,w,h],null,'contain');
const cover = (path, clip, text='') => ({layers:[image(path, null, clip),text]});
const plate = (paper, ...layers) => ({paper, layers});
const shot = (id, clip) => cover(site(id),clip);
const caption = (title,context,background,foreground) => rect(0,395,720,85,background)
  + label(26,450,title,33,foreground,500,'Georgia')
  + label(692,447,context,18,foreground,700,'Arial','end',1.8);
const trade = (name,sub,paper,color) => rect(0,375,720,105,paper)
  + label(28,442,name,46,color,400,'Impact')
  + label(690,440,sub,19,color,700,'Arial','end',1.6);
const fine = (name,number,color) => label(30,48,name,20,color,600,'Arial','start',3)
  + label(690,48,number,20,color,500,'Georgia','end');
function planetaryChart(){
  const colors=['#ceaf8a','#deae67','#4f9ce0','#cc6544','#d9975c','#d6b471','#8bdde7','#526fdb'];
  const names=['Mercurio','Venus','Tierra','Marte','Júpiter','Saturno','Urano','Neptuno'];
  const radii=[6,13,14,9,47,37,23,21];
  return {...plate('#112743',
    series(136,i => dot((i*59.12)%789,(i*i*18.6+17)%482, .7 + i%3*.55,i%2?'#62728a':'#415b7a'))
    + label(31,71,'El sistema solar',55,ink,500,'Georgia')
    + dot(-99,241,165,'#fa9e36') + dot(-104,241,158,'#ffd267')
    + series(8,i => {
      const x=[106,168,230,290,389,506,616,704][i];
      const y=241+(i%2?40:-40);
      return line(`M${x} ${y}v${i%2?70:-70}`,'#8aa0b4',1.2)
        + '<g transform="translate(0 '+y+') scale(1 @iso) translate(0 '+(-y)+')">'+dot(x,y,radii[i],colors[i])+'</g>' + (i===5?'<ellipse cx="506" cy="281" rx="63" ry="15" transform="rotate(-23 506 281)" stroke="#d6b471" stroke-width="6" fill="none"/>':'')
        + label(x,i%2?376:121,names[i],20,ink,500,'Arial','middle');
    }) + label(31,449,'CIENCIAS DE LA NATURALEZA',17,'#90c7dc',700,'Arial','start',2.5)
      + label(760,448,'Esquema sin escala',18,'#90c7dc',500,'Georgia','end')),viewWidth:800};
}
function geometryLesson(){
  return plate('#f7ecd9',
    label(32,68,'Geometría',49,'#133f28',500,'Georgia')
    + line('M32 93h656','#133f28')
    + '<g transform="translate(0 249) scale(1 @iso) translate(0 -249)">' + rect(43,173,153,153,'#176046')
    + dot(358,249,84,'#dd9267')
    + '<polygon points="502,326 590,165 678,326" fill="#427995"/></g>'
    + ['Cuadrado','Círculo','Triángulo'].map((shape,i)=>label([119,357,590][i],390,shape,29,'#153e2e',500,'Georgia','middle')).join(''));
}
function letters(){
  const alphabet=['A B C D E F G H I','J K L M N Ñ O P Q','R S T U V W X Y Z'];
  return plate('#214637',
    label(37,76,'Abecedario',53,'#ffecb9',500,'Georgia')
    + series(3,i => line('M33 '+(203+i*101)+'h654','#86a08c',1)
      + alphabet[i].split(' ').map((letter,k)=>label(65+k*74,190+i*101,letter,54,(i+k)%3===1?'#ffd69b':ink,500,'Georgia','middle')).join('')));
}
function botany(){
  return plate('#e5e9d8',fine('CUADERNO DE CAMPO','Granja Orea','#233f34')
    + line('M39 71h646','#233f34')
    + series(3,i=>{
      const x=[131,355,588][i], names=['Olivo','Encina','Pino'];
      const wood=i===0?'#687c43':i===1?'#335038':'#254a35';
      return `<g transform="translate(${x} 335)">` + line('M0 16Q17 -119 0 -208','#794731',4)
        + series(11,j=>{
          const sx=j%2?1:-1, dy=-23-j*15;
          return i===2
            ? line(`M4 ${dy}q${66*sx} -51 ${45*sx} -84 M4 ${dy}l${63*sx} -58 M4 ${dy}l${28*sx} -74`,wood,2.1)
            : `<g transform="translate(6 ${dy}) scale(${sx} 1)">`
              + line(i===0?'M0 0Q28 -46 79 -53Q36 -10 0 0':'M0 0C11 -17 13 -41 28 -38C37 -65 56 -63 72 -55Q86 -23 51 -18Q49 4 0 0',wood,2,j%3?wood:'#8c985e')
              + line('M0 0L64 -47','#b8b287',1.5) + '</g>';
        })+'</g>' + label(x,414,names[i],33,'#193f32',500,'Georgia','middle');
    }));
}
function maison(){
  return plate('#183a4a',
    grid('#a3ced2')
    + fine('ROCHE 03','F5 Arquitectos','#f2ebdf')
    + line('M25 378H695M80 373V250H194V139H598V374M194 219V180H554V220M72 250V204H460V248M595 250H80','#f8f2e7',4)
    + rect(227,177,49,26,'#d78955') + rect(355,177,40,26,'#da885e')
    + rect(192,257,39,113,'#da885e')
    + series(11,i => line('M'+(240+i*32)+' 264V366','#cfe1dd',2))
    + line('M145 364V270H578V367H145 M58 123H617 M80 115v18 M596 115v18 M614 136V377 M606 138h17 M606 376h17','#b3cccf',1.8)
    + label(29,448,'Estudio de fachada',26,ink,500,'Georgia')
    + label(692,444,'CROQUIS',17,ink,700,'Arial','end',3));
}
function awning(){
  return plate('#1b1b19',
    fine('TOLDOS NOA','A medida','#f5c756')
    + line('M170 337V91H530V337H170 M352 146V337 M154 337H550','#ece2d2',6)
    + series(11,i => {
      const x=100+i*46;
      return `<path d="M${155+i*36} 121h36L${x+46} 238v14q-23 32 -46 0v-14Z" fill="${i%2?'#efeee4':'#eabe52'}"/>`;
    })+label(356,425,'Madrid  ·  Tarragona',32,'#f5c756',500,'Georgia','middle'));
}
function textiles(){
  return plate('#efe8d8',
    image(local('noa-terraza'), [0,0,720,330]),
    label(26,421,'Lonas',51,'#28221d',500,'Georgia')
    + series(6,i=>rect(213+i*84,351,76,108,['#153241','#f1e3ba','#c97c59','#c1ccab','#969993','#e3b640'][i])
      + series(4,j=>rect(223+i*84+j*18,351,6,108,i%2?'#ffffff':'#eadcb1'))));
}
function panelStudy(){
  return plate('#182545', grid('#f1f1ff')
    + fine('PANELEX','Panel sándwich','#eaeff5')
    + series(3,i=>{
      const base = 327-i*91;
      const color = i===1?'#f0aa4c':'#d7e3ed';
      return `<g transform="translate(91,${base})">`
        + line('M0 0L245 -82L427 -28L179 58Z',color,2,color)
        + line('M0 0L179 58L427 -28V-13L179 74L0 15Z','#152746',1,i===1?'#d78533':'#819cb6')
        + (i===2?series(5,j=>line(`M${11+j*38} ${2+j*12}l245 -82`,'#7c95b6',5)):'')
        + '</g>' + line('M530 '+(base-25)+'h36','#fbab45',2)
        + label(577,base-17,i===1?'Núcleo':'Chapa',23,ink,500);
    })+label(26,452,'CUBIERTA    /    FACHADA    /    FRIGORÍFICO',17,'#f4b65b',700,'Arial','start',1.6));
}
function sportCourt(basket=false){
  const tone=basket?'#1f3965':'#336657';
  return plate(tone, label(32,67,basket?'Baloncesto':'Tenis',51,ink,700,'Arial')
    + label(686,64,'ZONA SPORT',21,ink,700,'Arial','end',2)
    + (basket ? rect(75,115,570,304,'#c57442') + line('M75 115h570v304H75ZM360 115V419 M75 217H193V317H75 M645 217H527V317H645',ink,4)
      + line('M75 133H136 A138 138 0 0 1 136 401H75M645 133H584A138 138 0 0 0 584 401H645',ink,4)
      + [193,360,527].map(x=>`<circle cx="${x}" cy="267" r="36" fill="none" stroke="${ink}" stroke-width="4"/>`).join('')
      : rect(63,142,594,273,'#aa4b35') + line('M63 142H657V415H63ZM360 127V430 M63 175H657M63 381H657M201 175V381M519 175V381M201 278H519',ink,4)));
}
function sculpture(){
  return plate('#17171b',
    grid('#ee572c',32)
    + label(24,77,'MONOPATÍN',52,ink,400,'Impact')
    + label(282,77,'MONKEY',52,'#fc5328',400,'Impact')
    + [145,554].map(x=>dot(x,332,58,'#101214')+dot(x,332,47,'#777c80')+dot(x,332,31,'#151616')+dot(x,332,9,'#fe4a28')).join('')
    + line('M145 332L227 333H475L551 255L527 159L510 99M553 330L551 255 M462 94H563','#c8d0cf',11)
    + line('M215 330H470L516 283 M463 94h31 M546 94h21 M550 227L534 164','#fe5426',17)
    + line('M105 286Q157 220 213 303','#dee4df',7)
    + label(33,441,'TALLER DE PATINETES ELÉCTRICOS',20,ink,700,'Arial','start',2));
}
function crosswalk(){
  const colors=['#570569','#0652a1','#009ddc'];
  return plate('#f6f6f3',label(32,65,'Formación vial',43,'#16163d',700)
    + series(3,i=>{
      const x=132+i*226;
      return '<g transform="translate('+x+' 225) scale(1 @iso)">' + [
        '<polygon points="-87,-36 -36,-87 36,-87 87,-36 87,36 36,87 -36,87 -87,36 -87,-36" stroke="#f8f3ec" stroke-width="5" fill="#cb332f"/>'
          + label(0,19,'STOP',57,ink,700,'Arial','middle'),
        line('M-86 -72H86L0 86Z','#c53330',20,'#ffffff'),
        dot(0,0,90,'#1254a5') + line('M-57 0H44 M12 -39L54 0L12 39','#fcfcf8',17)
      ][i] + '</g>'
      + label(x,385,['Stop','Ceda el paso','Sentido obligatorio'][i],21,'#19223a',600,'Arial','middle')
      + rect(25+i*224,438,224,8,colors[i]);
    }));
}
function crates(){
  return plate('#184129',label(29,79,'Frutas Megías',59,'#ffeed0',600,'Georgia')
    + series(4,i=>rect(0,404+i*16,720,16,['#ffde6b','#d35132','#296338','#ffde6b'][i]))
    + series(3,i=>{
      const x=133+i*224;
      const flesh=['#ff8b20','#d15445','#f1c84d'][i];
      return '<g transform="translate(0 250) scale(1 @iso) translate(0 -250)">'+dot(x,250,106,flesh)+dot(x,250,91,'#ffedd4')
        + repeat(x,250,10,36,()=>line('M0 -7L23 -77Q0 -90 -23 -77Z',flesh,3,flesh))
        + line('M'+x+' 146q-42 -47 -94 -23q36 39 94 23','#aac368',2,'#aac368')+'</g>';
    }));
}
function shears(){
  return plate('#e7dacc',
    label(360,77,'MY SPECIAL HAIR',25,dark,500,'Georgia','middle',6)
    + line('M285 282L451 112Q416 171 301 301M435 282L269 112Q304 171 419 301',dark,6)
    + [270,450].map(x=>`<circle cx="${x}" cy="317" r="33" fill="none" stroke="#252021" stroke-width="8"/>`).join('')
    + dot(360,221,7,'#c58a4d') + label(360,421,'Prótesis y cuidado capilar',36,dark,500,'Georgia','middle'));
}

// Captures are cropped to the authored campaign, leaving temporary offers,
// contact details, licence plates and students outside the wall prints.
const gallery = {
  '05-maquinaria': id => [
    shot(id, [.008,.03,.984,.959]),
    plate('#23351b', image(studio('120-mark-ii'),[0,0,720,401],[.009,.12,.988,.773]),caption('120 Mark II','HUSQVARNA','#23351b','#d8e396')),
    plate('#23351b', image(file('modelo-05'),[0,0,720,375]),
      trade('HUSQVARNA','FORESTAL','#23351b','#d8e396')),
    cover(studio('tienda-05'), [.001,.06,.432,.87],
      caption('Montijo','05 MAQUINARIA','#eee9dc','#294128')),
  ],
  'autoescuela-agora': id => [
    shot(id,[.098,0,.81,.984]),
    cover(studio('agora-montijo'),[.01,.04,.84,.83],caption('Montijo','AUTOESCUELA ÁGORA','#edf2f7','#233c70')),
    crosswalk(),
    plate('#edf2f7', image(local('agora-puebla'),[0,0,720,341],[.01,.028,.941,.656]),
      logo(id,195,351,330,68),
      label(360,454,'PUEBLA DE LA CALZADA',18,'#233c70',700,'Arial','middle',2)),
  ],
  'autos-rs-montijo': id => [
    plate('#10141c',image(site(id),[0,61,720,419],[.004,.26,.669,.51]),
      logo(id,23,9,230,43),label(687,38,'MONTIJO',16,ink,700,'Arial','end',2)),
    cover(studio('luces')),
    plate('#10141c',image(studio('ford-kuga'),[0,0,720,375],[.115,.212,.827,.518]),
      trade('FORD KUGA','AUTOS RS','#0a1b37','#f1efe6')),
    plate('#10141c',image(studio('mini-countryman'),[0,0,720,375],[.035,.051,.825,.592]),
      trade('MINI COUNTRYMAN','AUTOS RS','#f1efe6','#0a1b37')),
  ],
  'colegio-santo-tomas': id => [
    plate('#f2eade',image(site(id),[0,71,288,409],[.011,.141,.369,.672],'contain'),
      image(photo(id),[288,71,432,409]),logo(id,22,4,65,63),
      label(101,43,'Santo Tomás',32,'#1b4134',500,'Georgia'),
      label(692,41,'CIUDAD REAL',17,'#1b4134',700,'Arial','end',2)),
    letters(),
    geometryLesson(),
    plate('#144132',image(local('santo-tomas'),[0,0,720,297]),logo(id,54,311,155,148),
      label(449,368,'Colegio Santo Tomás',40,ink,500,'Georgia','middle'),
      label(449,422,'CIUDAD REAL',18,'#dfba63',700,'Arial','middle',3)),
    planetaryChart(),
  ],
  'f5-arquitectos': id => [
    shot(id),
    cover(photo(id),null,caption('Roche 03','F5 ARQUITECTOS','#e7e5df','#1d2525')),
    maison(),
    plate('#e9e9e2',image(local('roche-cenital'),[0,0,353,362]), image(local('roche-porche'),[367,0,353,362]),
      label(24,438,'Vivienda Roche 03',39,dark,500,'Georgia') + label(690,434,'F5',26,dark,700,'Arial','end')),
  ],
  'gigantes-street-food': id => [
    plate('#171717',image(site(id),[0,0,720,480],[.003,.022,.989,.947],'contain')),
    plate(dark,image(file('clasica'),[0,0,235,375]),image(file('cowboy'),[242,0,235,375]),image(file('smash-txuleta'),[484,0,236,375]),
      trade('HAMBURGUESAS','GIGANTES','#ea9b3c',dark)),
    cover(detail('gyoza'),null,trade('GYOZAS','GIGANTES',dark,ink)),
    cover(detail('nachos'),null,trade('NACHOS','GIGANTES',ink,dark)),
  ],
  'gonzalez-del-viejo': id => [
    plate('#fff',image(site(id),[0,79,720,401],[.025,.402,.948,.571],'contain'),
      logo(id,26,10,337,61),label(680,44,'FERRETERÍA',18,'#12437e',700,'Arial','end',2)),
    cover(photo(id)),
    plate('#fff', image(studio('taladro-gdv'),[16,30,372,403],[.072,.281,.37,.52],'contain'),
      label(397,141,'FSK',68,'#12447a',900)
      + label(397,198,'Taladro',38,'#142444',600)
      + label(397,245,'percutor',38,'#142444',600)
      + line('M397 279H657','#12447a',3)
      + label(397,355,'21 V',62,'#12447a',700)),
    plate('#0d3263',image(site(id),[0,0,353,371],[.278,.774,.209,.182]),
      image(site(id),[367,0,353,371],[.51,.404,.205,.191]),
      caption('Pintura y jardín','MONTIJO','#0d3263',ink)),
  ],
  'granja-orea': id => [
    plate('#f2ebdf',logo(id,54,112,248,248),
      label(331,157,'Aquí, lo mejor',49,'#18352a',500,'Georgia')
      + label(331,220,'ocurre al',49,'#18352a',500,'Georgia')
      + label(331,283,'aire libre.',49,'#18352a',500,'Georgia')
      + label(334,348,'GRANJA OREA',21,'#b95d20',700,'Arial','start',3)),
    cover(photo(id),null,caption('El guadarnés','HÍPICA','#16392d','#f6e8d1')),
    botany(),
    cover(local('orea-mural'),[.01,.354,.98,.446]),
    plate('#e4e6d3',
      image(local('orea-cuadra'),[18,18,333,342],[.031,.137,.944,.777]),
      image(local('orea-campo'),[369,18,333,342],[.014,.328,.96,.638]),
      label(31,430,'Escuela de equitación',43,'#193d31',500,'Georgia'),
      logo(id,586,373,99,94)),
  ],
  'jdc-gallery': id => [
    plate('#f7eee3',image(site(id),[0,55,720,425],[.056,.27,.831,.692]),
      logo(id,22,8,121,39), label(688,38,'FORMAL  ·  CASUAL',17,'#41352a',500,'Georgia','end',2)),
    cover(studio('duna')),
    cover(studio('lucy')),
    plate('#e8ded4', image(file('salon-jdc'),[0,0,298,395]),image(photo(id),[302,0,418,395]), caption('La boutique','MONTIJO','#e8ded4','#35251b')),
  ],
  'los-leones-nuptiae': id => [
    plate('#ebdec8',image(site(id),[0,56,720,382],[0,.057,.99,.879],'contain'),
      label(28,37,'LOS LEONES',22,dark,700,'Arial','start',2)
      + label(690,38,'Nuptiae',27,'#782438',500,'Georgia','end')
      + label(360,467,'MÉRIDA',16,'#3f2a22',600,'Arial','middle',3)),
    plate('#f5eee4',image(detail('ceremonia'),null,null,'contain')),
    plate('#4d1621',image(file('esmoquin'),null,null,'contain')),
    cover(photo(id),null,caption('Ceremonia','NUPTIAE','#4b1a2a','#efe8d9')),
  ],
  'megias-frutas': id => [
    plate('#1c3723', image(site(id),[0,0,720,444],[.001,.12,.997,.797],'contain'), rect(0,444,720,36,'#e17822') + label(360,469,'MAYORISTAS   /   CIUDAD REAL',17,'#193b2a',700,'Arial','middle',2)),
    cover(photo(id)),
    crates(),
    plate('#ffecb4',series(4,i=>rect(0,387+i*20,720,20,['#ee6516','#f3ad18','#154827','#ee6516'][i])),
      image(local('megias-tomates'),[0,0,720,249]),
      logo(id,170,267,380,108)),
  ],
  'monopatinmonkey': id => [
    plate('#111215',image(local('monkey-tarragona'),[0,0,396,480]),logo(id,474,30,169,160),
      label(428,279,'MONOPATÍN',53,ink,400,'Impact')
      + label(428,349,'MONKEY',78,'#fe4a22',400,'Impact')
      + label(431,417,'TARRAGONA',19,ink,700,'Arial','start',3)),
    cover(photo(id)),
    sculpture(),
    plate('#151618',image(local('monkey-ruta'),[0,0,357,480]),image(local('monkey-taller'),[363,0,357,480])),
  ],
  'my-special-hair': id => [
    shot(id,[.096,0,.804,.997]),
    plate('#fff',image(file('sistema-capilar'),null,null,'contain')),
    cover(detail('tinte'),[.234,0,.427,1]),
    shears(),
  ],
  panelex: id => [
    plate('#1b2547',image(photo(id),[0,0,720,316]),logo(id,270,321,177,128),
      label(27,411,'PANELEX',27,'#ecf2ff',700,'Arial','start',2)
      + label(692,411,'BADAJOZ',24,'#ed9848',700,'Arial','end',2)),
    plate('#182545',image(site(id),[0,0,345,480]),image(file('almacen-panelex'),[351,0,369,480])),
    panelStudy(),
    plate('#1e2c47',image(file('obra-merida'),[0,0,374,376],[.379,.02,.568,.793]),image(local('panelex-teja'),[379,0,341,376]), trade('PANELEX','OBRAS','#1e2c47','#f4e3d2')),
  ],
  'precios-locos': id => [
    shot(id,[.117,.032,.729,.77]),
    cover(photo(id)),
    plate('#fff',image(local('bosch'),[0,12,720,337],null,'contain'),
      trade('LAVADO','BOSCH','#f4ce1c','#a31817')),
    plate('#fff',image(local('corbero'),[0,12,720,344],null,'contain'),
      trade('COCINA','CORBERÓ','#7d1611','#f6d13a')),
  ],
  'quality-homes': id => [
    shot(id),
    cover(studio('q-cinco'),[.001,.004,.755,.752],caption('Q Cinco','CIUDAD REAL','#123944',ink)),
    cover(photo(id)),
    plate('#00465b',image(local('qc-jardin'),[0,0,720,211]),image(local('qc-piscina'),[0,221,720,177]),
      logo(id,159,415,411,51)),
  ],
  'toldos-noa': id => [
    shot(id,[.152,.007,.665,.779]),
    cover(photo(id)),
    awning(),
    textiles(),
  ],
  zonasport: id => [
    plate('#ffffff',image(site(id),[0,0,720,392],[.03,.024,.923,.904]),
      logo(id,18,399,123,71),label(680,449,'PUEBLA DE LA CALZADA  /  DESDE 1998',20,'#253773',700,'Arial','end',1)),
    cover(photo(id)),
    sportCourt(),
    plate('#f6f7f3',logo(id,143,62,436,279),
      label(360,412,'PÁDEL  ·  RUNNING  ·  MONTAÑA  ·  FITNESS',19,'#233874',700,'Arial','middle',1)),
    sportCourt(true),
  ],
};

// A narrow gutter, extruded from each print, keeps neighboring ink out of the
// smaller mip levels. Rotate vertical posters to keep their long side sharp.
const padding = 12;
const width = 4032;
const rows = new Map(installations.map(({w,h,d,showroom: {project,slot=0,side}}) =>
  [`${project}:${slot}`,(side==='left'||side==='right'?d:w)/h]));
const front = [], rest = [];
const pages = {};
for (const [id, make] of Object.entries(gallery)) {
  if (!campaigns.has(id)) throw new Error('Proyecto desconocido ' + id);
  const items = make(id);
  pages[id] = [];
  for (const [slot, entry] of items.entries()) {
    const aspect = rows.get(id+':'+slot) ?? (slot === 0 || slot === 1 ? 1.65 : 1.3);
    const cell = {id, slot, entry, aspect};
    (slot===0 ? front : rest).push(cell);
  }
}
for (const {showroom:{project,slot = 0}} of installations) {
  if (![...front,...rest].some(v=>v.id===project && v.slot===slot))
    throw new Error('Falta el arte de '+project+':'+slot);
}

async function render({entry, aspect}, tileWidth, tileHeight) {
  const flipped = aspect < 1;
  const w = Math.round(Math.max(tileWidth, tileHeight*aspect) * 2);
  const h = Math.round(w / aspect);
  const layers = [];
  for (const layer of entry.layers) {
    if (!layer) continue;
    if (typeof layer === 'string') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${entry.viewWidth ?? 720} 480" preserveAspectRatio="none">${layer.replaceAll('@iso',String(aspect*480/(entry.viewWidth??720)))}</svg>`;
      layers.push({input:Buffer.from(svg),left:0,top:0});
      continue;
    }
    const asset = sharp('public/'+layer.path);
    const [x,y,bw,bh] = layer.box ?? [0,0,720,480];
    const left = Math.round(w*x/720), top = Math.round(h*y/480);
    const tw = Math.round((x+bw)*w/720)-left, th = Math.round((y+bh)*h/480)-top;
    if (layer.clip) {
      const [x,y,w,h] = layer.clip;
      const m = await asset.metadata();
      const left = Math.round(m.width*x), top = Math.round(m.height*y);
      const width = Math.min(m.width-left, Math.round(m.width*w));
      const height = Math.min(m.height-top,Math.round(m.height*h));
      asset.extract({left,top,width,height});
    }
    const input = await asset.resize(tw,th,{fit:layer.fit,background:'#00000000'}).png().toBuffer();
    layers.push({input,left,top});
  }
  const frame = await sharp({create:{width:w,height:h,channels:3,background:entry.paper ?? dark}})
    .composite(layers).png().toBuffer();
  return sharp(frame).rotate(flipped ? 90 : 0).resize(tileWidth,tileHeight,{fit:'fill'})
    .extend({top:padding,left:padding,right:padding,bottom:padding,extendWith:'copy'}).png().toBuffer();
}

const layers = [];
let height = 0;
async function pack(cells, columns, slotWidth, slotHeight) {
  const w = slotWidth-2*padding, h = slotHeight-2*padding;
  for (const [i,cell] of cells.entries()) {
    const left = i % columns * slotWidth;
    const top = height + Math.floor(i/columns)*slotHeight;
    pages[cell.id][cell.slot] = [left+padding,top+padding,cell.aspect<1?-w:w,h];
    layers.push({input:await render(cell,w,h),left,top});
  }
  height += Math.ceil(cells.length/columns)*slotHeight;
}
await pack(front,6,672,408);
await pack(rest,10,400,308);
if (height>4096) throw new Error('Divide las ilustraciones en dos atlas');
const atlas = await sharp({create:{width,height,channels:3,background:dark}}).composite(layers).png().toBuffer();
await mkdir(directory,{recursive:true});
await mkdir(folder,{recursive:true});
async function output(name, source, size, quality=90) {
  const image = await sharp(source).resize(size).webp({quality,effort:5,smartSubsample:true}).toBuffer();
  const version = createHash('sha256').update(image).digest('hex').slice(0,12);
  await writeFile(directory+'/'+name,image);
  console.log(name,Math.round(image.length/1024)+' KiB');
  return name+'?v='+version;
}
const large = await output('archivo-4k.webp',atlas,width);
const small = await output('archivo-2k.webp',atlas,width/2);

// Only the closest shop uses its detail print. Keep one map within 9 MiB
// of mipmapped RGBA even when all five slots are in use.
const fineWidth=1600, fineHeight=1080;
const details={};
await mkdir(directory+'/detalle',{recursive:true});
for (const id of Object.keys(pages)){
  const items = [...front,...rest].filter(cell=>cell.id===id);
  if (items.length>5) throw Error('Se admiten hasta cinco expositores por comercio');
  const book=[],tiles=[];
  for(const [index,entry] of items.entries()){
    const top=index<2?0:fineHeight/2;
    const columns=index<2?2:Math.max(1,items.length-2);
    const pos=index<2?index:index-2;
    const left=Math.round(fineWidth*pos/columns);
    const w=Math.round(fineWidth*(pos+1)/columns)-left-2*padding;
    const h=fineHeight/2-2*padding;
    const flip=entry.aspect<1;
    tiles.push([left+padding,top+padding,flip?-w:w,h]);
    book.push({input:await render(entry,w,h),left,top});
  }
  const cover = await sharp({create:{width:fineWidth,height:fineHeight,channels:3,background:dark}}).composite(book).png().toBuffer();
  const file=await output('detalle/'+id+'.webp',cover,fineWidth,89);
  details[id]={tiles,file};
}
const map = {width,height,large,small,pages,fineWidth,fineHeight,details};
await writeFile(folder+'/sheet.json',JSON.stringify(map,null,0)+'\n');
console.log(`${Object.keys(pages).length} comercios · ${layers.length} impresiones · ${width} × ${height} px`);
