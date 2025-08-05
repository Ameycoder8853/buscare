
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SchoolProfile } from '@/types';

export function UserNav() {
  const [user] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const [profile, setProfile] = useState<SchoolProfile | null>(null);
  const [isManager, setIsManager] = useState(false);
  const router = useRouter();


  useEffect(() => {
    const fetchUserData = async () => {
      const managerEmail = localStorage.getItem('managerEmail');
      const schoolId = localStorage.getItem('schoolId');

      if (managerEmail && schoolId) {
        setIsManager(true);
        const schoolDocRef = doc(db, 'schools', schoolId);
        const schoolDoc = await getDoc(schoolDocRef);
        if (schoolDoc.exists()) {
          const schoolData = schoolDoc.data() as SchoolProfile;
          setProfile({...schoolData, email: managerEmail });
        } else {
          setProfile({ name: 'Manager Account', email: managerEmail, photoURL: '' } as SchoolProfile)
        }
      } else if (user) {
        setIsManager(false);
        const schoolDocRef = doc(db, 'schools', user.uid);
        const schoolDoc = await getDoc(schoolDocRef);
        if (schoolDoc.exists()) {
          const schoolData = schoolDoc.data() as SchoolProfile;
          setProfile(schoolData);
        }
      }
    };
    fetchUserData();
  }, [user]);
  
  const handleLogout = async () => {
    if (isManager) {
      localStorage.removeItem('managerEmail');
      localStorage.removeItem('schoolId');
      router.push('/signin');
    } else {
      await signOut();
      localStorage.removeItem('schoolId');
      router.push('/signin');
    }
  }

  const name = profile?.name || 'School';
  const email = profile?.email || 'school@example.com';
  const photoURL = profile?.photoURL;
  const fallback = name?.charAt(0)?.toUpperCase() || 'S';


  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-9 w-9">
            {photoURL && <AvatarImage src={photoURL} alt="User avatar" />}
            <AvatarFallback>{fallback}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{name}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => router.push('/dashboard/settings?view=profile')}>
                Profile
            </DropdownMenuItem>
           {!isManager && (
             <DropdownMenuItem onSelect={() => router.push('/dashboard/settings?view=team')}>
                Team Management
            </DropdownMenuItem>
           )}
            <DropdownMenuItem onSelect={() => router.push('/dashboard/billing')}>
                Billing
            </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout}>
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
