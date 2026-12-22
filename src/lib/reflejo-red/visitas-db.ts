import { db } from '@/lib/db';
import { visitLog } from './visitas';

export type { Report } from './visitas';
export const visits = visitLog(db.$client);
export const getVisits = visits.report;
