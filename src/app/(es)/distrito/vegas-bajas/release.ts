// Actualizar juntos después de verificar el instalador definitivo de esta versión.
// Cero o una huella vacía mantienen cerrados tanto el enlace como la redirección.
export const bytes: number = 671496647;
export const sha256: string = '249A63801F5F8B820C9753DD3D6EED638D88F6C7072E17D8C29FCE5CB646C870';

export const version = '0.2.0-prueba';
export const downloadPath = '/descargas/vegas-bajas/VegasBajas-Instalar-0.2.0-prueba.exe';

export function validInstaller(size: number, digest: string) {
  return Number.isSafeInteger(size) && size > 0 && typeof digest === 'string' &&
    digest.length === 64 && /^[0-9a-f]{64}$/i.test(digest) && !/^0+$/.test(digest);
}

export const windowsReady = validInstaller(bytes, sha256);
