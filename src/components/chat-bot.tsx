
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { MessageSquare, Send, X, Bot, Loader2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import Textarea from 'react-textarea-autosize';
import { chat, ChatInput } from '@/ai/flows/chat';
import { cn } from '@/lib/utils';
import Logo from './logo';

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

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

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
  }, [messages]);


  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="primary"
          size="icon"
          className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <MessageSquare className="h-8 w-8" />
        </Button>
      </PopoverTrigger>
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
            {messages.map((message, index) => (
                <div key={index} className={cn("flex items-start gap-3", message.role === 'user' ? 'justify-end' : '')}>
                     {message.role === 'model' && (
                        <div className="bg-primary/10 p-2 rounded-full flex-shrink-0">
                            <Bot className="h-5 w-5 text-primary" />
                        </div>
                    )}
                    <div className={cn(
                        "p-3 rounded-lg max-w-[80%]",
                        message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                    )}>
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                </div>
            ))}
             {isLoading && (
                 <div className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded-full flex-shrink-0">
                        <Bot className="h-5 w-5 text-primary" />
                    </div>
                    <div className="p-3 rounded-lg bg-muted">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    </div>
                 </div>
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
                className="flex-1 resize-none"
                minRows={1}
                maxRows={4}
              />
              <Button onClick={handleSend} disabled={isLoading || !input.trim()}>
                <Send className="h-4 w-4" />
                <span className="sr-only">Send</span>
              </Button>
            </div>
          </CardFooter>
        </Card>
      </PopoverContent>
    </Popover>
  );
}

// Add a variant to Button
declare module '@/components/ui/button' {
    interface ButtonProps {
        variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'primary';
    }
}
