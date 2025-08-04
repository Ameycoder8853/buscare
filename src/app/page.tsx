
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Logo from '@/components/logo';
import { ArrowRight, Bus, ShieldCheck, Users } from 'lucide-react';
import Image from 'next/image';
import { ThemeToggle } from '@/components/theme-toggle';

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle />
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link href="/signin">Sign In</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">
                Sign Up <ArrowRight className="ml-2 h-4 w-4 hidden sm:inline" />
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="font-headline text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                    The Smart Way to Manage Your School Buses
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    BusCare provides a comprehensive, easy-to-use platform for schools to manage buses, track maintenance, and ensure student safety.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                   <Button asChild size="lg">
                    <Link href="/signup">
                      Get Started for Free
                    </Link>
                  </Button>
                   <Button asChild variant="outline" size="lg" className="sm:hidden">
                     <Link href="/signin">
                      Sign In
                    </Link>
                  </Button>
                </div>
              </div>
              <Image
                src="https://placehold.co/600x400.png"
                width={600}
                height={400}
                alt="BusCare Dashboard Screenshot"
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last lg:aspect-square"
                data-ai-hint="bus dashboard user interface"
              />
            </div>
          </div>
        </section>

        <section id="features" className="w-full bg-muted/40 py-12 md:py-24 lg:py-32">
          <div className="container max-w-7xl px-4 md:px-6">
            <div className="mx-auto flex max-w-5xl flex-col items-center justify-center space-y-4 text-center">
                <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm">Key Features</div>
                <h2 className="font-headline text-3xl font-bold tracking-tighter sm:text-5xl">Everything You Need, Nothing You Don't</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                    From fleet management to parent communication, BusCare has you covered.
                </p>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 py-12 sm:grid-cols-2 md:grid-cols-3">
              <div className="grid gap-2 rounded-lg border bg-card p-6 text-card-foreground shadow-sm transition-all hover:scale-105 hover:shadow-md">
                <div className="flex items-center gap-3">
                    <Bus className="h-8 w-8 text-primary" />
                    <h3 className="text-xl font-bold">Fleet Management</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Easily add, edit, and track every bus in your fleet. View key details like mileage, driver info, and capacity at a glance.
                </p>
              </div>
              <div className="grid gap-2 rounded-lg border bg-card p-6 text-card-foreground shadow-sm transition-all hover:scale-105 hover:shadow-md">
                <div className="flex items-center gap-3">
                    <ShieldCheck className="h-8 w-8 text-primary" />
                    <h3 className="text-xl font-bold">AI Maintenance</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  AI-powered scheduling predicts and assigns maintenance tasks, ensuring your fleet is always safe and compliant.
                </p>
              </div>
              <div className="grid gap-2 rounded-lg border bg-card p-6 text-card-foreground shadow-sm transition-all hover:scale-105 hover:shadow-md">
                <div className="flex items-center gap-3">
                    <Users className="h-8 w-8 text-primary" />
                    <h3 className="text-xl font-bold">Role-Based Access</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Dedicated dashboards for Admins, Managers, and Drivers, providing the right information to the right people.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t">
        <div className="container flex h-20 max-w-7xl flex-col items-center justify-center gap-2 px-4 text-sm text-muted-foreground sm:h-auto sm:flex-row sm:justify-between sm:py-4 md:px-6">
            <p>© {new Date().getFullYear()} BusCare. All rights reserved.</p>
             <div className="flex items-center gap-4">
                <Link href="#" className="hover:text-foreground">Privacy Policy</Link>
                <Link href="#" className="hover:text-foreground">Terms of Service</Link>
            </div>
        </div>
      </footer>
    </div>
  );
}
