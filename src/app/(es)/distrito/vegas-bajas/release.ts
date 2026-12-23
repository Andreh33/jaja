// Actualizar juntos después de verificar el instalador definitivo de esta versión.
// Cero o una huella vacía mantienen cerrados tanto el enlace como la redirección.
export const bytes: number = 672925569;
export const sha256: string = 'E2A4CA44616CBB855A1ABE7EB7A9EEEB82EEF5190814A31BFF0BB814AC9B1D14';

export const version = '0.3.0-prueba';
export const downloadPath = '/descargas/vegas-bajas/VegasBajas-Instalar-0.3.0-prueba.exe';

export function validInstaller(size: number, digest: string) {
  return Number.isSafeInteger(size) && size > 0 && typeof digest === 'string' &&
    digest.length === 64 && /^[0-9a-f]{64}$/i.test(digest) && !/^0+$/.test(digest);
}

export const windowsReady = validInstaller(bytes, sha256);
