'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'prefetch' | 'onMouseEnter' | 'onTouchStart' | 'onFocus'> & {
  href: string;
};

// For dynamic destinations, let Next.js warm the route on intent. Remember
// the exact URL so changing a search or enquiry does not warm its new URL.
export default function IntentLink({ href, ...props }: Props) {
  const [requested, setRequested] = useState<string>();
  const prepare = () => setRequested(href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={requested === href ? null : false}
      onMouseEnter={prepare}
      onTouchStart={prepare}
      onFocus={prepare}
    />
  );
}
