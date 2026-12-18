import ServicePage, { offerMetadata } from '@/components/services/ServicePage';

export const metadata = offerMetadata('web');

export default function WebPlanPage() {
  return <ServicePage kind="web" />;
}
