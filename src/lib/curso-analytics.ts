export type AttemptRow = {
  id: string;
  name: string | null;
  phone: string | null;
  finishedAt: number | null;
  score: number | null;
  total: number | null;
  passed: boolean;
  practice: number | null;
  practicePassed: boolean | null;
  risk: boolean;
  certificate: string | null;
  company: string | null;
  points: (number | null)[];
};
export type ModuleAnalysis = {
  moduleId: string;
  order: number;
  title: string;
  questions: {
    id: string;
    order: number;
    prompt: string;
    answered: number;
    correct: number;
    correctRate: number | null;
  }[];
};
export const SKILLS = ['Diagnóstico', 'Demostración', 'Alcance', 'Negociación', 'Relevo'];
export function summary(attempts: AttemptRow[]) {
  const complete = attempts.filter((a) => a.finishedAt !== null && a.total && a.score !== null);
  const passed = complete.filter((a) => a.passed);
  const practical = complete.filter((a) => a.practice !== null);
  const skills = SKILLS.map((label, i) => {
    const points = practical
      .map((a) => a.points[i])
      .filter((v): v is number => v !== null && Number.isInteger(v) && v >= 0 && v <= 2);
    return {
      label,
      count: points.length,
      full: points.filter((v) => v === 2).length,
      rate: points.length ? Math.round((points.reduce((sum, n) => sum + n, 0) * 50) / points.length) : null,
    };
  });
  return {
    total: complete.length,
    passed: passed.length,
    passRate: complete.length ? Math.round((passed.length * 100) / complete.length) : null,
    testRate: complete.length
      ? Math.round((complete.reduce((sum, a) => sum + (a.score ?? 0) / a.total!, 0) * 100) / complete.length)
      : null,
    practical: practical.length,
    practicalPassed: practical.filter((a) => a.practicePassed).length,
    critical: practical.filter((a) => a.risk).length,
    skills,
  };
}
function cell(value: string | number | null) {
  // Protect legacy names copied to a spreadsheet without changing the saved record.
  const text = String(value ?? '');
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function csvReport(attempts: AttemptRow[], current: boolean) {
  const header = [
    'Comercial',
    'Teléfono',
    'Fecha UTC',
    'Edición',
    'Test',
    'Preguntas',
    'Porcentaje del test',
    'Empresa del caso',
    'Puntos del caso sobre 10',
    'Error crítico',
    'Caso práctico',
    'Resultado',
    'Referencia interna',
  ];
  const rows = attempts.map((a) => [
    a.name,
    a.phone,
    a.finishedAt ? new Date(a.finishedAt).toISOString() : null,
    current ? 'Diciembre de 2026' : 'Anterior',
    a.score,
    a.total,
    a.total && a.score !== null ? Math.round((100 * a.score) / a.total) + '%' : null,
    a.company,
    a.practice,
    a.practice === null ? null : a.risk ? 'Sí' : 'No',
    a.practice === null ? null : a.practicePassed ? 'Superado' : 'Para repasar',
    a.finishedAt === null ? 'Pendiente' : a.passed ? 'Aprobado' : 'No superado',
    a.certificate,
  ]);
  return [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
