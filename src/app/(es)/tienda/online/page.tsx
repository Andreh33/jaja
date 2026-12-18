import ServicePage, { offerMetadata } from '@/components/services/ServicePage';

export const metadata = offerMetadata('shop');

export default function OnlinePlanPage() {
  return <ServicePage kind="shop" />;
}
