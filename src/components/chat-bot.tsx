
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { MessageSquare, Send, X, Bot, Loader2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import Textarea from 'react-textarea-autosize';
import { chat, ChatInput } from '@/ai/flows/chat';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { doc, onSnapshot } from 'firebase/firestore';
import type { SchoolProfile } from '@/types';

interface Message {
  role: 'user' | 'model';
  content: string;
}

export function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [user] = useAuthState(auth);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);

  useEffect(() => {
    if (user) {
      const schoolId = localStorage.getItem('schoolId') || user.uid;
      const unsub = onSnapshot(doc(db, "schools", schoolId), (doc) => {
        if (doc.exists()) {
          setSchoolProfile(doc.data() as SchoolProfile);
        }
      });
      return () => unsub();
    }
  }, [user]);

  const isProPlan = schoolProfile?.subscriptionStatus === 'active';

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    if (!isProPlan) {
        const modelMessage: Message = { role: 'model', content: "The BusCare Assistant is a premium feature. To unlock the power of our AI chatbot and get instant answers about your fleet, please [upgrade your plan](/dashboard/billing)." };
        setMessages((prev) => [...prev, modelMessage]);
        setIsLoading(false);
        return;
    }

    try {
        const schoolId = localStorage.getItem('schoolId');
        if(!schoolId) {
            throw new Error("School ID not found");
        }
      const chatInput: ChatInput = { 
        message: input, 
        schoolId: schoolId,
        history: messages 
      };
      const result = await chat(chatInput);
      const modelMessage: Message = { role: 'model', content: result.response };
      setMessages((prev) => [...prev, modelMessage]);
    } catch (error) {
      console.error('Chatbot error:', error);
       const errorMessage: Message = { role: 'model', content: "Sorry, I'm having trouble connecting. Please try again later." };
       setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };
  
   useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages, isLoading]);


  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          size="icon"
          className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <AnimatePresence>
            {isOpen ? (
                 <motion.div
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 90 }}
                    transition={{ duration: 0.2 }}
                >
                    <X className="h-8 w-8" />
                </motion.div>
            ) : (
                 <motion.div
                    initial={{ scale: 0, rotate: 90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: -90 }}
                    transition={{ duration: 0.2 }}
                 >
                    <MessageSquare className="h-8 w-8" />
                </motion.div>
            )}
           </AnimatePresence>
        </Button>
      </PopoverTrigger>
       <AnimatePresence>
       {isOpen && (
         <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
         >
            <PopoverContent
                side="top"
                align="end"
                className="w-[90vw] max-w-[400px] p-0 border-0"
                sideOffset={16}
            >
                <Card className="flex flex-col h-[70vh]">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-primary/20 p-2 rounded-full">
                            <Bot className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="font-headline">BusCare Assistant</CardTitle>
                            <CardDescription>Your AI fleet helper</CardDescription>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                    <X className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent ref={scrollAreaRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                    <AnimatePresence>
                    {messages.map((message, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.3 }}
                            className={cn("flex items-start gap-3", message.role === 'user' ? 'justify-end' : '')}
                        >
                            {message.role === 'model' && (
                                <div className="bg-primary/10 p-2 rounded-full flex-shrink-0">
                                    <Bot className="h-5 w-5 text-primary" />
                                </div>
                            )}
                            <div className={cn(
                                "p-3 rounded-lg max-w-[80%] whitespace-pre-wrap",
                                message.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-muted rounded-bl-none'
                            )}>
                                {message.content.includes("[upgrade your plan]") ? (
                                    <p className="text-sm">
                                        The BusCare Assistant is a premium feature. To unlock the power of our AI chatbot and get instant answers about your fleet, please{' '}
                                        <Link href="/dashboard/billing" className="font-bold text-primary underline" onClick={() => setIsOpen(false)}>
                                            upgrade your plan
                                        </Link>.
                                    </p>
                                ) : (
                                    <p className="text-sm">{message.content}</p>
                                )}
                            </div>
                        </motion.div>
                    ))}
                    </AnimatePresence>
                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-start gap-3"
                        >
                            <div className="bg-primary/10 p-2 rounded-full flex-shrink-0">
                                <Bot className="h-5 w-5 text-primary" />
                            </div>
                            <div className="p-3 rounded-lg bg-muted rounded-bl-none">
                                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                            </div>
                        </motion.div>
                    )}
                </CardContent>
                <CardFooter className="border-t p-4">
                    <div className="flex w-full items-center gap-2">
                    <Textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                        }
                        }}
                        placeholder="Ask about your fleet..."
                        className="flex-1 resize-none rounded-full p-2 text-start text-center"
                        minRows={1}
                        maxRows={4}
                    />
                    <Button onClick={handleSend} disabled={isLoading || !input.trim()} size="icon" className="flex-shrink-0 rounded-full">
                        <Send className="h-4 w-4" />
                        <span className="sr-only">Send</span>
                    </Button>
                    </div>
                </CardFooter>
                </Card>
            </PopoverContent>
         </motion.div>
       )}
      </AnimatePresence>
    </Popover>
  );
}
