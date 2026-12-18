import type { ProjectType } from './project-inquiry';
import type { PageKey } from './international-routes';

const services: Record<string, ProjectType> = {
  '/tienda/web': 'web',
  '/tienda/online': 'tienda',
  '/tienda/seo': 'seo',
  '/tienda/agente-ia': 'ia',
};

export function projectType(path: string): ProjectType | undefined {
  if (path.startsWith('/diseno-web/')) return 'web';
  if (path.startsWith('/tienda-online/')) return 'tienda';
  if (path.startsWith('/agente-ia/')) return 'ia';
  return Object.hasOwn(services, path) ? services[path] : undefined;
}

/** No search parameters from the source URL are copied into an enquiry. */
export function projectDestination(path: string) {
  const type = projectType(path);
  return type ? '/contacto?tipo=' + type + '#proyecto' : '/contacto#proyecto';
}

/** Closest translated page for routes that have no one-to-one language equivalent. */
export function commercialFallback(path: string): PageKey | undefined {
  if (path === '/propuesta') return 'contact';
  if (path.startsWith('/proyectos/')) return 'projects';
  switch (projectType(path)) {
    case 'web':
      return 'web';
    case 'tienda':
      return 'shop';
    case 'ia':
      return 'ai';
    case 'seo':
      return 'services';
  }
}
