// The client portal only displays the documents already returned by Stripe.
const madrid = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', year: 'numeric' });

type DatedInvoice = {
  created: number;
  effective_at?: number | null;
  status_transitions?: { finalized_at?: number | null } | null;
};

export function invoiceDate(invoice: DatedInvoice) {
  return invoice.effective_at ?? invoice.status_transitions?.finalized_at ?? invoice.created;
}

export function billingCalendar<T extends DatedInvoice>(documents: T[], now = new Date()) {
  const year = madrid.format(now);
  const recent = [...documents].sort((a, b) => invoiceDate(b) - invoiceDate(a));
  const yearOf = (item: T) => madrid.format(invoiceDate(item) * 1000);
  const count = recent.filter(item => yearOf(item) === year).length;
  const boundary = recent.findIndex(item => yearOf(item) < year);
  return { year, recent, count, divider: boundary < 0 ? recent.length : boundary };
}
