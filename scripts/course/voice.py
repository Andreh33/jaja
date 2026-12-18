"""Local-only original Spanish voice track. Input is a list of five chapters per class."""
from pathlib import Path
import hashlib
import json
import re
import sys
import wave
import numpy as np
from scipy.signal import butter, sosfilt
from piper_tts import PiperVoice, SynthesisConfig

BASE = Path('.local/voz')
BUILD = Path('.local/curso-build/r4')
BUILD.mkdir(parents=True, exist_ok=True)
MODEL = BASE/'es_ES-davefx-medium.onnx'
if hashlib.sha256(MODEL.read_bytes()).hexdigest() != 'd2c9224e122321aac3c33343957fff4d0f465226cb74c66b0f520ca3f8c0dd07':
    raise ValueError('Comprueba la versión de DaveFX antes de continuar.')
DATA = json.loads((BASE/'films.json').read_text(encoding='utf8'))
VOICE = PiperVoice.load(MODEL)
RATE = 22050
READ = {
    'Latech': 'Látec', 'F5': 'efe cinco', '05 Maquinaria': 'Cero Cinco Maquinaria',
    'WhatsApp': 'guasap', 'online': 'on láin', 'IVA': 'iva', 'Autos RS': 'Autos erre ese',
    'JDC Gallery': 'jota de ce gáleri', 'boutique': 'butíc', 'Quality Homes': 'Cuóliti Jóums',
    'Panelex': 'Panélex', 'web': 'web', 'webs': 'webs',
}

def speak(line, idx, chapter):
    # Split by the actual sentence stops, so pauses and text cues describe the same take.
    phrases = re.split(r'(?<=[.!?])\s+', line)
    output, markers, n = [], [], 0
    for part in phrases:
        spoken = part
        for a,b in READ.items():
            spoken = spoken.replace(a,b)
        slow = ('euros' in part or 'IVA' in part or '?' in part or 'cuarenta' in part)
        length = (1.078 if slow else 1.026) + .008*((idx+chapter)%3)
        config = SynthesisConfig(length_scale=length, noise_scale=.536, noise_w_scale=.573, volume=.97)
        samples = [piece.audio_float_array for piece in VOICE.synthesize(spoken,syn_config=config)]
        if not samples:
            raise ValueError('No hay señal: '+spoken)
        arr = np.concatenate(samples)
        # Keep consonant onsets and breath before clipping long digital silences.
        valid = np.flatnonzero(np.abs(arr)>.004)
        arr = arr[max(0,valid[0]-int(.05*RATE)):valid[-1]+int(.101*RATE)]
        fade = min(380, len(arr)//7)
        arr[:fade] *= np.linspace(0,1,fade)
        arr[-fade:] *= np.linspace(1,0,fade)
        if output:
            gap = int(RATE*(.369 if phrases[len(markers)-1].endswith('?') else .237))
            output.append(np.zeros(gap,dtype=np.float32))
            n+=gap
        output.append(arr)
        markers.append({'text':part,'begin':round(n/RATE,5),'duration':round(len(arr)/RATE,5)})
        n+=len(arr)
    audio = sosfilt(butter(2,69,fs=RATE,btype='highpass',output='sos'),np.concatenate(output))
    audio = np.tanh(audio*1.17)
    target=np.sqrt(np.mean(audio**2))
    peak=np.max(np.abs(audio))
    gain=min(.882/peak, .137/target)
    audio*=gain
    if n/RATE < 1.22 or n/RATE>29 or max(abs(audio))<.24:
        raise ValueError('Verifica el corte: '+line)
    return audio, markers

def write_chapter(order,chapter,take):
    for line_index,text in enumerate(take['lines']):
        name=f'{order}-{chapter}-{line_index}'
        key=hashlib.sha256((text+str(READ)+'r4d').encode('utf-8')).hexdigest()
        file=BUILD/(name+'.wav')
        meta=BUILD/(name+'.json')
        if file.exists() and meta.exists() and json.loads(meta.read_text(encoding='utf8'))['hash']==key:
            continue
        track,marks=speak(text,line_index,chapter)
        with wave.open(str(file),'wb') as f:
            f.setparams((1,2,RATE,len(track),'NONE','not compressed'))
            f.writeframes((track*32767).astype('<i2').tobytes())
        meta.write_text(json.dumps({'hash':key,'text':text,'duration':len(track)/RATE,'phrases':marks},ensure_ascii=False),encoding='utf8')
        print(name,round(len(track)/RATE,2),round(len(text)/(len(track)/RATE),1),'c/s',flush=True)

for module,chapters in enumerate(DATA):
    if len(sys.argv)>1 and module+1!=int(sys.argv[1]):
        continue
    for index,chapter in enumerate(chapters):
        write_chapter(module,index,chapter)
