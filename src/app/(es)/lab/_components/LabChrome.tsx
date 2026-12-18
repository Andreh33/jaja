'use client';
import { usePathname } from 'next/navigation';

export default function LabChrome({ nav, footer, children }: {
  nav: React.ReactNode; footer: React.ReactNode; children: React.ReactNode;
}) {
  const path = usePathname();
  return path === '/lab/1998' ? children : <>{nav}{children}{footer}</>;
}
