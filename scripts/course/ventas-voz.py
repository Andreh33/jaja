"""Voces de la práctica de ventas. Solo genera materiales en el taller local."""
import sys
import re
import hashlib
import json
import wave
import subprocess
from pathlib import Path
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

BASE = Path('.local/voz')
SRC = Path('src/lib/ventas')
TARGET = Path('.local/ventas-media')
WORK = Path('.local/ventas-voz')
TARGET.mkdir(parents=True, exist_ok=True)
WORK.mkdir(parents=True, exist_ok=True)
RATE = 22050
SOURCES = {
    'davefx': ('d2c9224e122321aac3c33343957fff4d0f465226cb74c66b0f520ca3f8c0dd07', '7d82d069eccca0f87963bd23c33166fe1ef6d24a6b231543931bfe692397f256'),
    'sharvard': ('234dc4cf0fdb53ccb76b9b2c4d7ef1330364762674c1b78c1b62d8608c528a54','c3d92a576c2fb5ac5120c9feeb6dd09e6577a564e20c75b91981ee1ceb441a90')
}
def sha(data):
    return hashlib.sha256(data).hexdigest()
def load(key):
    return json.loads((SRC / (key+'.json')).read_text(encoding='utf-8'))

def jobs():
    for key in ['web','tpv','ops','shop']:
        data=load(key)
        for i, t in enumerate(data['turns']):
            name=key+'-'+str(i)+'-'
            yield name+'q',data['role'],t['line']
            yield name+'m','coach',t['options'][0]['said']
            for o in t['options']:
                yield name+str(o['score']),data['role'],o['answer']
    for i, t in enumerate(load('aperturas')):
        yield 'inicio-'+str(i),'coach',t['sample']
    for key, file in [('duda','dudas'),('freno','objeciones')]:
        for i,t in enumerate(load(file)):
            name=key+'-'+str(i)+'-'
            yield name+'q',('customer-m' if i%2 else 'customer-f'), t['q' if key=='duda' else 'client']
            yield name+'m','coach',t['a' if key=='duda' else 'sample']
            if key=='freno':
                yield name+'p','coach',t['ask']

def pronunciation(line):
    replacements = {
        'Latech':'Látec', 'WhatsApp':'guasap', 'online':'on láin',
        'TPV':'te pe uve', 'SEO':'séo', 'CRM':'ce erre eme', 'IVA':'iva', 'Bizum':'Bízum',
        'ERP':'e erre pe', 'Instagram':'Ínstagram','Google':'Gúguel', 'González del Viejo':'González del Viejo',
        'M':'eme', 'T-17':'te diecisiete', 'webs':'webs', '«':'', '»':'',
    }
    text = line.replace('«','').replace('»','')
    for key,value in replacements.items():
        text=re.sub(r'\b'+re.escape(key)+r'\b',value,text)
    return text

def external(*args):
    return subprocess.run(list(args),capture_output=True,encoding='utf-8',errors='replace',check=True)
MODELS={}
def actor(name):
    if name not in MODELS:
        path=BASE/('es_ES-'+name+'-medium.onnx')
        for f,digest in zip([path,Path(str(path)+'.json')],SOURCES[name]):
            if sha(f.read_bytes())!=digest: raise ValueError('Modelo inesperado: '+name)
        MODELS[name]=PiperVoice.load(path)
    return MODELS[name]

def record(role,line,path,boost=1.0):
    coach=role=='coach'
    engine=actor('davefx' if coach else 'sharvard')
    parts=re.split(r'(?<=[.!?])\s+',pronunciation(line))
    data=[np.zeros(round(RATE*.065),dtype=np.float32)]
    for i,part in enumerate(parts):
        speaker=None if coach else (1 if role=='customer-f' else 0)
        pace=(1.07 if coach else 1.045 if speaker==1 else 1.065)
        if '?' in part: pace+=.04
        pace*=boost
        conf=SynthesisConfig(speaker_id=speaker, length_scale=pace,noise_scale=.52 if coach else .49,noise_w_scale=.54,volume=.815,sentence_silence=.08)
        pieces=[chunk.audio_float_array for chunk in engine.synthesize(part,syn_config=conf)]
        if not pieces: raise ValueError('Toma vacía')
        ar=np.concatenate(pieces)
        valid=np.flatnonzero(np.abs(ar)>.004)
        ar=ar[max(0,valid[0]-int(.05*RATE)):valid[-1]+int(.078*RATE)]
        fade=min(230,len(ar)//8)
        ar[:fade]*=np.linspace(0,1,fade)
        ar[-fade:]*=np.linspace(1,0,fade)
        if i: data.append(np.zeros(round(RATE*(.29 if parts[i-1].endswith('?') else .165)),dtype=np.float32))
        data.append(ar)
    data.append(np.zeros(round(RATE*.11),dtype=np.float32))
    track=np.concatenate(data)
    wav=WORK/(path.stem+'.wav')
    with wave.open(str(wav),'wb') as out:
        out.setparams((1,2,RATE,0,'NONE','not compressed'))
        out.writeframes(np.clip(track*32766,-32766,32766).astype('<i2').tobytes())
    eq='highpass=f=73,equalizer=f=3100:t=q:w=1.3:g=-1.2,acompressor=threshold=0.15:ratio=1.8:attack=17:release=145,loudnorm=I=-17:TP=-2.2:LRA=9,aresample=44100'
    external('ffmpeg','-v','error','-y','-threads','1','-i',str(wav),'-af',eq,'-map_metadata','-1','-ac','1','-c:a','libmp3lame','-b:a','96k',str(path))

def run():
    manifest={}
    report=[]
    for i,(name,role,line) in enumerate(jobs()):
        path=TARGET/(name+'.mp3')
        check=WORK/(name+'.json')
        source=sha((role+'|'+line+'|ventas2').encode())
        if not path.exists() or not check.exists() or json.loads(check.read_text())['source']!=source or name in sys.argv[1:]:
            record(role,line,path)
            check.write_text(json.dumps({'source':source}))
        duration=float(external('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(path)).stdout)
        if len(line.split())/duration*60>218 and (name in sys.argv[1:] or not check.with_suffix('.paced').exists()):
            factor=min(1.27,len(line.split())/duration*60/204)
            record(role,line,path,factor)
            check.with_suffix('.paced').write_text(str(factor))
            duration=float(external('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(path)).stdout)
        samples=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ar','8000','-ac','1','-f','s16le','-'],capture_output=True,check=True).stdout,dtype='<i2').astype('float32')/32768
        amp=np.abs(samples)
        envelope=np.array([max(p) for p in np.array_split(amp,56)])
        waveform=[int(round(v)) for v in envelope*98/max(envelope)]
        if not .48<duration<40 or np.max(amp)>.996 or np.max(amp)<.04: raise ValueError('Revisar señal: '+name)
        digest=sha(path.read_bytes())
        manifest[name]={'sha256':digest,'size':path.stat().st_size,'duration':round(duration,2),'levels':waveform,'source':source}
        report.append([name,role,len(line.split())/duration*60,round(duration,2),line])
        print(i+1,name,round(duration,2),flush=True)
    (WORK/'escucha.json').write_text(json.dumps(report,ensure_ascii=False),encoding='utf-8')
    (SRC/'sonido.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n',encoding='utf-8')
    print('TOTAL',len(manifest),sum(t['duration'] for t in manifest.values()),flush=True)
if __name__=='__main__': run()
