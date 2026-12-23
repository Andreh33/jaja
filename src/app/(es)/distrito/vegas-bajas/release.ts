// Actualizar juntos después de verificar el instalador definitivo de esta versión.
// Cero o una huella vacía mantienen cerrados tanto el enlace como la redirección.
export const bytes: number = 679855599;
export const sha256: string = 'EF78A304C405C704DF9DFC7F8DEAA2B3CFC850BE69868114751A080494FC3A64';

export const version = '0.3.1-prueba';
export const downloadPath = '/descargas/vegas-bajas/VegasBajas-Instalar-0.3.1-prueba.exe';

export function validInstaller(size: number, digest: string) {
  return Number.isSafeInteger(size) && size > 0 && typeof digest === 'string' &&
    digest.length === 64 && /^[0-9a-f]{64}$/i.test(digest) && !/^0+$/.test(digest);
}

export const windowsReady = validInstaller(bytes, sha256);
