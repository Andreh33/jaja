import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appleHandheld, lightEntry, recoverStartup, RendererStartError } from '../src/components/reflejo/access';
import { presets, scenePixelLimit } from '../src/components/reflejo/graphics';
import { getValley } from '../src/components/reflejo/vega/data';

test('iPhone y iPad se identifican incluso si el navegador oculta el uso táctil o solicita el sitio de escritorio',()=>{
  const apple=(userAgent:string,maxTouchPoints=0,platform='')=>appleHandheld({userAgent,maxTouchPoints,platform});
  assert.equal(apple('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) CriOS/125.0'),true);
  assert.equal(apple('Mozilla/5.0 (iPad; CPU OS 16_3 like Mac OS X)'),true);
  assert.equal(apple('Macintosh',5,'MacIntel'),true);
  assert.equal(apple('Macintosh',0,'MacIntel'),false);
  assert.equal(apple('Android Mobile',5,'Linux'),false);
  assert.equal(apple('Windows',10,'Win32'),false);
});

test('El intento ligero queda acotado al arranque interrumpido, sin tocar el perfil de PC',()=>{
  for(const phase of ['textures','street','lighting','renderer','arrival','map'] as const){
    assert.equal(lightEntry(true,phase,null),true);
    assert.equal(lightEntry(false,phase,null),false);
    assert.equal(lightEntry(true,phase,'0'),false);
  }
  for(const phase of ['return','ready','engine','play',undefined] as const)assert.equal(lightEntry(true,phase,null),false);
  assert.equal(lightEntry(true,undefined,'1'),true);
  assert.equal(scenePixelLimit(presets.balanced,true,false,true),1240000);
  const customized={...presets.balanced,shadows:'ultra' as const};
  assert.equal(scenePixelLimit(customized,true,false,true),1240000);
  assert.equal(scenePixelLimit({...customized,scale:95},true,false,true),Infinity);
  assert.equal(scenePixelLimit({...customized,target:1440},true,false,true),Infinity);
  assert.equal(scenePixelLimit(presets.performance,true,true,true),786432);
  assert.equal(scenePixelLimit(presets.ultra,true,false,true),Infinity);
  assert.equal(scenePixelLimit(presets.balanced,false,false),Infinity);
});

test('Solo se renueva un lienzo móvil si falla al crearse y sin anular la elección del usuario',()=>{
  const cause=new TypeError('precision');
  const error=new RendererStartError(cause);
  assert.equal(error.cause,cause);
  assert.equal(recoverStartup(error,true,0,null),true);
  assert.equal(recoverStartup(error,true,1,null),false);
  assert.equal(recoverStartup(error,true,0,'0'),false);
  assert.equal(recoverStartup(error,false,0,null),false);
  assert.equal(recoverStartup(cause,true,0,null),false);
});

test('Dos solicitudes usan la misma descarga y se recuperan de un mapa truncado sin reutilizar la caché',async t=>{
  const modes:(RequestCache|undefined)[]=[];
  t.mock.method(globalThis,'fetch',async (_url:string,options?:RequestInit)=>{
    modes.push(options?.cache);
    if(modes.length===1)return new Response('{"plazas":[');
    return new Response(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
  });
  const a=getValley();
  assert.equal(getValley(),a);
  const data=await a;
  assert.equal(data.plazas.length,3);
  assert.equal(await getValley(),data);
  assert.deepEqual(modes,[undefined,'reload']);
});
