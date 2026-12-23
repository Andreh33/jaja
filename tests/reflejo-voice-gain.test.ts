import assert from 'node:assert/strict';
import test from 'node:test';
import {voiceBank, voiceChannel} from '../src/components/reflejo/voice-bank';
import {voiceGain} from '../src/components/reflejo/voice-gain';
import {voiceLines} from '../src/components/reflejo/voice-lines';

const quiet = 'v-bbd912071171dbbe-033be022a9caaac2.mp3';
const normal = 'v-8e47def2640a138b-0c3d6b80761ee351.mp3';

test('J01 · solo se sube la toma baja y el pico real conserva medio decibelio de margen',()=>{
  assert.equal(voiceGain(quiet,.93),.93*1.2);
  assert.ok(-1.48+20*Math.log10(voiceGain(quiet,1))<-.5);
  assert.equal(voiceGain(normal,.93),.93);
  assert.equal(voiceGain(quiet.replace('033be022','12345678'),.93),.93);
  assert.equal(voiceGain(undefined,.93),.93);
  assert.equal(voiceGain(quiet,0),0);
});

test('El ajuste por toma se conserva al moverse, sin afectar a la frase siguiente ni a la escucha privada',async()=>{
  const bank=voiceBank(), channel=voiceChannel(bank);
  const line=voiceLines.find(l=>l.id==='J01')!;
  const node=()=>({connect(){},disconnect(){},gain:{value:0,setTargetAtTime(value:number){this.value=value}},
    pan:{value:0,setTargetAtTime(){}}});
  const levels:ReturnType<typeof node>[]=[];
  const context={
    state:'running',currentTime:0,createGain(){const g=node();levels.push(g);return g;},
    createStereoPanner:node,createBufferSource:()=>({...node(),start(){},stop(){}})
  } as unknown as AudioContext;
  bank.warm=()=>{};
  bank.load=async()=>({duration:2} as AudioBuffer);
  channel.connect(context,node() as unknown as AudioNode);
  channel.level(1);
  for(const [file,preview,factor] of [[quiet,false,1.2],[normal,false,1],[quiet,true,1]] as const) {
    channel.position(.9,0);
    let started=false;
    channel.play({line,clip:{line:line.id,voice:'test',file,bytes:preview?new Uint8Array(4):undefined}},
      ()=>{started=true;});
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(started);
    const level=levels.at(-1)!;
    assert.equal(level.gain.value,.9*factor);
    channel.position(.38,-.2);
    channel.position(.38,-.3);
    assert.equal(level.gain.value,.38*factor);
    channel.stop();
  }
  channel.dispose();
});
