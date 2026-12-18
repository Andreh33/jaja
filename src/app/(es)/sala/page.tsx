import { liveSharing } from '@/lib/shared-experiences';
import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import Room from './Room';
import Navbar from '@/components/layout/Navbar';
export const metadata:Metadata={title:'Sala compartida de Latech',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function Page(){if(!liveSharing)redirect('/demo/motor-0-1-compare-0');return <><Navbar/><main id="main-content"><Room/></main></>}
