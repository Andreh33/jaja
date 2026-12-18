import { redirect } from 'next/navigation';
import { getCommercialId } from '@/lib/curso-auth';
import { getCourseState } from '@/lib/curso';
import { buildExam } from '@/lib/curso-exam';
import Exam from './Exam';

export const dynamic = 'force-dynamic';
export default async function ExamenPage() {
  const commercialId = await getCommercialId();
  if (!commercialId) redirect('/cursos');
  if (!(await getCourseState(commercialId)).examUnlocked) redirect('/cursos');
  const paper = await buildExam(commercialId, true);
  return <Exam key={paper.ticket} {...paper} />;
}
