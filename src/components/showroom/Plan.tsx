import { useId } from 'react';

/** A set of editable floor plans, drawn in metres on a modular grid. */
export default function Plan({index=0}: {index?:number}) {
  const id = useId().replaceAll(':','');
  const split = [105,122,163,91][index];
  return <svg viewBox="0 0 240 148" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <defs>
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0H6V6" opacity=".17" strokeWidth=".6"/></pattern>
      <pattern id={id+'d'} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" opacity=".45" strokeWidth=".6"/></pattern>
    </defs>
    <path d="M0 0H240V148H0Z" fill={'url(#'+id+')'} stroke="none"/>
    <g transform={index%2?'translate(240 0) scale(-1 1)':''}>
      <rect x="17" y="12" width="207" height="122" fill={'url(#'+id+'d)'} strokeWidth="1"/>
      <path d="M18 134V12H186V41H224V134H160V128H18Z" fill="#103446" strokeWidth="3.2"/>
      <path d={'M'+split+' 12V51m0 16V108m0 12V128M'+split+' 72H176M192 72H224M159 72V134M'+(split+4)+' 12V36'}/>
      <path d="M22 18H53V26H31V60H22ZM35 32H49V53H35ZM22 85H45V124H22ZM26 89H40V94H26ZM64 20H90V52H64ZM169 97H204V124H169ZM194 101V119M167 74H221V81H167Z" strokeWidth=".8"/>
      <path d="M125 21v40h46V21ZM131 23v9h15v-9ZM150 23v9h15v-9Z" opacity={index===2?0:1} strokeWidth=".7"/>
      <path d={'M'+split+' 52q-14 0-14 15h14m55 20q15 0 15-15h-15'} strokeWidth=".7"/>
      <path d="M31 12H76M18 72V94M53 128H88M196 134H214" stroke="#53e0f6" strokeWidth="3.5"/>
      <path d="M18 6H185M18 4V8M185 4V8M9 12V126M7 12H11M7 126H11" strokeWidth=".6"/>
      <circle cx="73" cy="94" r="13"/><circle cx="73" cy="94" r="9" strokeWidth=".5"/>
    </g>
  </svg>;
}
