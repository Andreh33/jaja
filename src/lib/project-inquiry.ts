export const inquiryLabels = {
  web: 'Página web',
  tienda: 'Tienda online',
  seo: 'Posicionamiento SEO',
  ia: 'Asistente de IA',
  medida: 'Desarrollo a medida',
  otro: 'Quiero orientación',
} as const;
export type ProjectType = keyof typeof inquiryLabels;
export function inquiryType(value: unknown): ProjectType {
  return typeof value === 'string' && Object.hasOwn(inquiryLabels, value) ? (value as ProjectType) : 'web';
}
export type ProjectInquiry = { type: ProjectType; name: string; business: string; message: string };
export function projectInquiryMessage(inquiry: ProjectInquiry) {
  return [
    'Hola, LATECH. Quiero hablar de mi proyecto.',
    `Necesito: ${inquiryLabels[inquiry.type]}`,
    `Nombre: ${inquiry.name.trim()}`,
    ...(inquiry.business.trim() ? [`Negocio: ${inquiry.business.trim()}`] : []),
    `Mi idea: ${inquiry.message.trim()}`,
  ].join('\n\n');
}
