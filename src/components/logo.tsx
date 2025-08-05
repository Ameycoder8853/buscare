import { BusFront } from 'lucide-react';
import Link from 'next/link';

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <BusFront className="h-8 w-8 text-primary" />
      <span className="font-headline text-2xl font-bold text-foreground">BusCare</span>
    </Link>
  );
}
