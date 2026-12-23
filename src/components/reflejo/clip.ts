// Capture the rendered game only. Never request the microphone or screen.
export function clipFormat(surface: HTMLCanvasElement|null) {
  if(!surface?.captureStream || typeof MediaRecorder==='undefined')return '';
  return ['video/mp4','video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
    .find(type=>MediaRecorder.isTypeSupported?.(type))??'';
}

export function clip(surface:HTMLCanvasElement, type:string, signal:AbortSignal, progress:(remaining:number)=>void){
  return new Promise<File>((resolve,reject)=>{
    const stream=surface.captureStream(30);
    let recorder:MediaRecorder|undefined;
    let timer:number|undefined;
    const chunks:Blob[]=[];
    const cleanup=()=>{
      window.clearInterval(timer);
      signal.removeEventListener('abort',cancel);
      if(recorder){
        recorder.onstop=recorder.ondataavailable=recorder.onerror=null;
        if(recorder.state!=='inactive')recorder.stop();
      }
      stream.getTracks().forEach(track=>track.stop());
    };
    function cancel(){
      cleanup();reject(new Error('Grabación interrumpida'));
    }
    try{
      recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:10_000_000});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onerror=cancel;
      recorder.onstop=()=>{
        cleanup();
        if(!chunks.length){reject(new Error('No hay fotogramas'));return}
        const mime=(chunks[0].type||type).split(';')[0];
        resolve(new File(chunks,'reflejo-latech.'+(mime==='video/mp4'?'mp4':'webm'),{type:mime}));
      };
      signal.addEventListener('abort',cancel,{once:true});
      recorder.start();
      const until=performance.now()+8000;
      timer=window.setInterval(()=>{
        const left=until-performance.now();
        progress(Math.max(0,Math.ceil(left/1000)));
        if(left<=0&&recorder?.state==='recording'){
          window.clearInterval(timer);
          recorder.stop();
        }
      },100);
    }catch{cancel()}
  });
}