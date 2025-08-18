
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import Logo from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import { useScroll, motion, useMotionValueEvent } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuthState } from "react-firebase-hooks/auth";
import { auth } from "@/lib/firebase/config";

export function Navbar() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [user] = useAuthState(auth);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (latest > previous && latest > 150) {
      setHidden(true);
    } else {
      setHidden(false);
    }
  });
  
  return (
    <motion.nav
      variants={{
        visible: { y: 0 },
        hidden: { y: "-100%" },
      }}
      animate={hidden ? "hidden" : "visible"}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    >
      <div className="container flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          {user ? (
             <Button asChild>
                <Link href="/dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
          ) : (
            <>
                <Button asChild variant="ghost" className="hidden sm:inline-flex">
                    <Link href="/signin">Sign In</Link>
                </Button>
                <Button asChild>
                    <Link href="/signup">
                    Get Started <ArrowRight className="ml-2 h-4 w-4 hidden sm:inline" />
                    </Link>
                </Button>
            </>
          )}
        </div>
      </div>
    </motion.nav>
  );
}
