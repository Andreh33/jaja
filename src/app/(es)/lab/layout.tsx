import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import LabChrome from './_components/LabChrome';

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return <LabChrome nav={<Navbar />} footer={<Footer />}>{children}</LabChrome>;
}
