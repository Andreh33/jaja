import { createHash } from 'node:crypto';

export function courseReference(attemptId: string) {
  const key = createHash('sha256')
    .update('latech-course-certificate-' + attemptId)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return 'LT-' + key.match(/.{4}/g)!.join('-');
}
