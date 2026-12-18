/** Synthetic values for the local data set, never credentials. */
export const DEMO_PHONE = '00000002612';
export const DEMO_NAME = 'Demo del estudio';
export const SAMPLE_NAME = 'Alumno de prueba';
export const SAMPLE_COOKIE = 'latech_local_course_sample';
export function isSampleNumber(number: string | undefined): number is string {
  return Boolean(number && /^000\d{13}$/.test(number));
}
export const DEMO_ATTEMPT = 'ensayo-formacion-comercial-r4';
