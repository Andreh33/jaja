import type { Program } from '@/lib/lab-retro';

type Symbol = Program|'salir'|'disco';
const designs: Record<Symbol,React.ReactNode> = {
  proyectos:<><path fill="#f3a43a" d="M1 4h6v1h7v8H1z"/><path fill="#fff2b0" d="M3 4h8v8H3z"/><path fill="#ffe575" d="M2 7h13l-2 7H1z"/><path fill="#b57532" d="M6 9h6v1H6zM5 11h5v1H5z"/></>,
  tele:<><path fill="#dac7a8" d="M1 3h14v11H1z"/><path fill="#5b655b" d="M2 4h10v8H2z"/><path fill="#6ec1ca" d="M3 5h8v6H3z"/><path fill="#e2fffd" d="M4 6h4v1H4z"/><path fill="#242c3d" d="M13 5h1v2h-1zm0 4h1v2h-1zM3 14h2v1H3zm8 0h2v1h-2z"/><path fill="#73ff85" d="M13 12h1v1h-1z"/></>,
  consola:<><path fill="#ced4cf" d="M1 2h14v12H1z"/><path fill="#112d3b" d="M2 5h12v8H2z"/><path fill="#28538c" d="M2 3h9v1H2z"/><path stroke="#b3ffb2" fill="none" d="m3 7 2 2-2 2m4 0h3"/></>,
  pistas:<><path fill="#1e845f" d="M2 2h12v12H2z"/><path fill="#a2ffe5" d="M4 3h2v5H4zm2 3h5v2H6zm4 0h2v7h-2z"/><path fill="#ffdb6b" d="M1 4h1v2H1zm0 4h1v2H1zm0 4h1v2H1zM14 4h1v2h-1zm0 4h1v2h-1zm0 4h1v2h-1zM3 3h4v3H3zm6 7h4v3H9z"/></>,
  ritmo:<><path fill="#22364d" d="M1 3h14v10H1z"/><path fill="#eee7c2" d="M2 4h12v6H2z"/><path fill="#e35e57" d="M2 5h12v2H2z"/><path fill="#586377" d="M4 11h8v2H4z"/><path fill="#19253c" d="M3 6h3v3H3zm7 0h3v3h-3z"/><path fill="#dfdcc8" d="M4 7h1v1H4zm7 0h1v1h-1z"/></>,
  tomas:<><path fill="#dbeaf2" d="M3 4h10l-1 10H4z"/><path fill="#74849a" d="M4 5h8v2H4zm1 3h1v5H5zm3 0h1v5H8zm2 0h1v5h-1z"/><path fill="#f4d184" d="M3 3h7v3H3z"/><path fill="#b0ccd8" d="M8 1h5v4H8z"/></>,
  ayuda:<><path fill="#fffadf" d="M3 1h7l3 3v11H3z"/><path fill="#d6b77c" d="M10 1h1v1h1v1h1v2h-3z"/><path fill="#386ca2" d="M5 6h6v1H5zm0 2h6v1H5zm0 2h6v1H5zm0 2h4v1H5z"/></>,
  salir:<><path fill="#a55b39" d="M3 1h10v14H3z"/><path fill="#fde0a7" d="M5 3h6v12H5z"/><path stroke="#197253" fill="none" strokeWidth="2" d="M1 8h12m-4-4 4 4-4 4"/></>,
  disco:<><path fill="#3c74b3" d="M1 1h12l2 2v12H1z"/><path fill="#d7ddc6" d="M3 8h10v6H3zM4 1h7v5H4z"/><path fill="#38536e" d="M8 2h2v3H8zM5 10h6v1H5zM5 12h5v1H5z"/></>,
};

export default function Pixel({ kind }:{kind:Symbol}){
  return <svg viewBox="0 0 16 16" aria-hidden shapeRendering="crispEdges" width={32} height={32}>{designs[kind]}</svg>;
}
