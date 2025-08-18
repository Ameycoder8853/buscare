
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import {
  ShieldCheck,
  Users,
  Bus,
  ArrowRight,
  Play,
  GaugeCircle,
  Bell,
  Wrench,
  Siren,
  Route,
  ClipboardList,
  LayoutDashboard
} from "lucide-react";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useAuthState } from "react-firebase-hooks/auth";
import { auth } from "@/lib/firebase/config";


const whyChooseFeatures = [
  {
    icon: ShieldCheck,
    title: "AI Maintenance",
    desc: "AI-powered scheduling predicts and assigns maintenance, ensuring your fleet is always safe and compliant.",
    color: "text-blue-400",
  },
  {
    icon: Users,
    title: "Role-Based Access",
    desc: "Dedicated dashboards for Admins, Managers, and Drivers, providing the right info to the right people.",
    color: "text-purple-400",
  },
  {
    icon: Bus,
    title: "Complete Fleet Management",
    desc: "Easily add, edit, and track every bus. View key details like mileage, driver info, and capacity.",
    color: "text-pink-400",
  },
];


const howItWorks = [
  {
    step: "01",
    title: "Register Your School",
    description: "Start by creating an account for your school to get access to the dashboard.",
  },
  {
    step: "02",
    title: "Add Buses & Staff",
    description: "Easily add your buses, drivers, and managers to the platform.",
  },
  {
    step: "03",
    title: "Track with AI",
    description: "Our AI generates maintenance schedules and you get alerts for overdue tasks.",
  },
];

const stats = [
  { number: "50+", label: "Schools Onboarded" },
  { number: "1,000+", label: "Buses Managed" },
  { number: "99%", label: "Uptime" },
  { number: "24/7", label: "Support" },
];

const testimonials = [
  {
    quote: "BusCare has revolutionized how we manage our fleet. The AI maintenance alerts are a lifesaver.",
    author: "Mr. Sharma",
    role: "Principal, Delhi Public School",
  },
  {
    quote: "As a transport manager, I can finally sleep at night. Knowing all our buses are tracked and maintained is priceless.",
    author: "Priya K.",
    role: "Transport Manager",
  },
  {
    quote: "The driver dashboard is simple and gives me all the info I need for my route and schedule.",
    author: "Rahul S.",
    role: "Bus Driver",
  },
];


const integrations = [
  "Firebase Auth", "Firestore", "Google AI", "Next.js", "Tailwind CSS", 
  "ShadCN UI", "Lucide Icons", "Vercel"
];

const faqs = [
  {
    q: "Is BusCare free to use?",
    a: "We offer a freemium model. Core features are free for small fleets, with paid plans for larger schools with more features."
  },
  {
    q: "How does the AI maintenance work?",
    a: "Our AI uses bus mileage, average daily use, and standard maintenance intervals to predict and schedule tasks like oil changes and inspections."
  },
  {
    q: "Is the data secure?",
    a: "Yes, all data is securely stored using Firebase's best-in-class security features."
  }
];

const footerLinks = {
  Product: ["Dashboard", "Features", "Pricing"],
  Company: ["About", "Blog", "Contact"],
  Support: ["Help Center", "FAQs", "Discord"],
  Legal: ["Privacy Policy", "Terms of Service"],
};

export default function LandingPage() {
  const [user] = useAuthState(auth);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <Navbar />

      <main
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-16 transition-all duration-1000"
      >
        <div className="space-y-20">
          {/* Hero Section */}
          <section className="text-center space-y-8 pt-16 md:pt-24">
            <ScrollReveal yOffset={20}>
              <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight font-headline">
                <span className="bg-gradient-to-r from-primary via-fuchsia-500 to-accent bg-clip-text text-transparent">
                  Smart School Bus
                </span>
                <br />
                Management System
              </h1>
            </ScrollReveal>
             <ScrollReveal yOffset={20} delay={0.1}>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
                Transform your school's transportation with AI-powered maintenance, real-time tracking, and seamless communication. Ensure safety and efficiency for your entire fleet.
              </p>
            </ScrollReveal>
             <ScrollReveal yOffset={20} delay={0.2}>
              {!user && (
                <div className="flex justify-center items-center flex-wrap gap-4 pt-4">
                  <Button asChild size="lg" className="bg-gradient-to-r from-primary to-fuchsia-600 hover:from-primary/90 hover:to-fuchsia-600/90 text-white font-semibold rounded-lg px-6 py-3 transition-transform hover:scale-105 shadow-lg shadow-primary/20">
                    <Link href="/signup">
                      Get Started For Free
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="bg-transparent border-muted-foreground/50 hover:bg-muted/50 hover:border-muted-foreground rounded-lg px-6 py-3 transition-transform hover:scale-105">
                    <Link href="/signin">
                      Sign In
                    </Link>
                  </Button>
                </div>
              )}
            </ScrollReveal>
          </section>

          {/* Why Choose Us Section */}
          <section id="why-choose-us" className="text-center space-y-12">
            <ScrollReveal>
              <div className="space-y-4">
                <h2 className="text-3xl md:text-4xl font-bold font-headline">Why Choose BusCare?</h2>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                  Powerful AI technology meets intuitive design to deliver an exceptional fleet management experience.
                </p>
              </div>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {whyChooseFeatures.map((item, index) => (
                <ScrollReveal key={index} delay={index * 0.1}>
                  <div
                    className="bg-card/50 p-8 rounded-xl border border-border/20 shadow-sm hover:shadow-lg hover:border-primary/30 transition-all duration-300 transform hover:-translate-y-2"
                  >
                    <div className="flex justify-center mb-4">
                      <div className={`p-3 bg-card rounded-full`}>
                        <item.icon className={`h-8 w-8 ${item.color}`} />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-2">{item.title}</h3>
                    <p className="text-muted-foreground">{item.desc}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>
          
          {/* How It Works Section */}
          <section className="space-y-12">
            <ScrollReveal>
              <h2 className="text-3xl md:text-4xl font-bold text-center font-headline">How It Works</h2>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
              {howItWorks.map((item, index) => (
                <ScrollReveal key={item.step} delay={index * 0.1}>
                  <div className="relative p-8 border border-foreground/10 rounded-xl overflow-hidden bg-card/50 transition-all duration-300 hover:border-primary/30 hover:shadow-primary/20 hover:shadow-lg hover:-translate-y-1">
                    <div className="text-8xl font-black text-foreground/5 absolute -top-4 -left-2 select-none">
                      {item.step}
                    </div>
                    <div className="relative z-10 pt-10">
                      <h3 className="text-2xl font-semibold mb-3 text-foreground">{item.title}</h3>
                      <p className="text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>

          {/* Stats Section */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12">
            {stats.map((stat, i) => (
              <ScrollReveal key={i} delay={i * 0.1}>
                <div className="text-center hover:scale-105 transition-transform duration-200">
                  <div className="text-4xl font-bold text-primary">{stat.number}</div>
                  <div className="text-muted-foreground">{stat.label}</div>
                </div>
              </ScrollReveal>
            ))}
          </section>

          {/* Video Tutorial Section */}
          <section id="video-tutorial" className="text-center space-y-6">
            <ScrollReveal>
              <h2 className="text-3xl md:text-4xl font-bold font-headline">See BusCare in Action</h2>
              <p className="text-muted-foreground mb-4">
                Watch this short video to see how easily you can manage your fleet.
              </p>
            </ScrollReveal>
            <ScrollReveal delay={0.1}>
            <div className="flex justify-center">
              <div className="relative w-full md:w-[80%] lg:w-[70%] rounded-xl overflow-hidden shadow-2xl shadow-primary/20 border-2 border-primary/20"
                style={{
                    background: 'radial-gradient(circle, hsla(var(--primary), 0.1) 0%, transparent 60%)'
                }}
              >
                <video
                  controls
                  className="w-full h-auto rounded-xl"
                  poster="https://placehold.co/1280x720.png"
                  data-ai-hint="dashboard tutorial"
                >
                  <source src="https://cdn.pixabay.com/video/2024/05/27/211932_large.mp4" type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              </div>
            </div>
            </ScrollReveal>
          </section>

          {/* Testimonials */}
          <section className="bg-muted/50 rounded-3xl p-8 md:p-12">
            <ScrollReveal>
              <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 font-headline">What Our Users Say</h2>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {testimonials.map((t, i) => (
                <ScrollReveal key={i} delay={i * 0.1}>
                  <div
                    className="bg-card p-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 border"
                  >
                    <p className="text-muted-foreground italic mb-4">"{t.quote}"</p>
                    <div className="font-semibold text-foreground">{t.author}</div>
                    <div className="text-muted-foreground text-sm">{t.role}</div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>

          {/* CTA Section */}
           <ScrollReveal>
            <section className="bg-gradient-to-r from-primary to-fuchsia-600 text-primary-foreground rounded-xl p-10 md:p-16 text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-4 font-headline">Ready to Modernize Your Fleet?</h2>
              <p className="text-lg mb-8 opacity-90">Join BusCare and bring safety and efficiency to your school's transport.</p>
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 font-medium rounded-full text-lg px-8 py-4 transition-transform hover:scale-105"
              >
                {user ? (
                    <Link href="/dashboard">
                        <LayoutDashboard className="mr-2 h-5 w-5" />
                        Go to Dashboard
                    </Link>
                ) : (
                    <Link href="/signup">Sign Up Today</Link>
                )}
              </Button>
            </section>
          </ScrollReveal>

          <section className="text-center space-y-10">
            <ScrollReveal>
              <h2 className="text-3xl md:text-4xl font-bold font-headline">Powered by Modern Tech</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                BusCare is built on a reliable and scalable tech stack.
              </p>
            </ScrollReveal>
            <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
              {integrations.map((item, index) => (
                 <ScrollReveal key={item} delay={index * 0.05}>
                    <span className="px-6 py-2 border border-border rounded-full bg-card/80 transition-all duration-200 hover:bg-primary/10 hover:border-primary/50 hover:scale-105 hover:text-foreground">{item}</span>
                 </ScrollReveal>
              ))}
            </div>
          </section>

          <section className="bg-muted/30 p-10 rounded-xl space-y-8">
            <ScrollReveal>
              <h2 className="text-3xl md:text-4xl font-bold text-center font-headline">Frequently Asked Questions</h2>
            </ScrollReveal>
            <div className="space-y-4 max-w-3xl mx-auto">
              {faqs.map((item, i) => (
                <ScrollReveal key={i} delay={i * 0.1}>
                  <div className="bg-card p-5 rounded-lg border border-border transition-all duration-200 hover:border-primary/50 hover:bg-card/80 hover:scale-[1.01]">
                    <h4 className="font-semibold text-primary mb-1">Q: {item.q}</h4>
                    <p className="text-muted-foreground">A: {item.a}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-card py-12 mt-20 border-t border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm text-muted-foreground">
              {Object.entries(footerLinks).map(([title, links]) => (
                  <div key={title}>
                      <h4 className="font-semibold text-foreground mb-2">{title}</h4>
                      <ul className="space-y-1">
                          {links.map(link => <li key={link}><Link href="#" className="hover:text-primary transition-colors">{link}</Link></li>)}
                      </ul>
                  </div>
              ))}
            </div>
          </ScrollReveal>
          <ScrollReveal delay={0.2}>
            <div className="mt-10 pt-6 border-t border-border text-center text-muted-foreground">
              <p>© {new Date().getFullYear()} BusCare. All rights reserved.</p>
            </div>
          </ScrollReveal>
        </div>
      </footer>
    </div>
  );
}
