"use client"

import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ChatBubble, TypingIndicator } from './chat-bubble';
import { SuggestedPrompts } from './suggested-prompts';
import { answerStartupQuery } from '@/ai/flows/startup-query-answer';
import { contextualFollowUp } from '@/ai/flows/contextual-follow-up';

type Message = {
  role: 'user' | 'ai';
  content: string;
};

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      let aiResponse: string;

      if (messages.length === 0) {
        // First query
        const result = await answerStartupQuery({ question: userMessage });
        aiResponse = result.answer;
      } else {
        // Follow-up
        const chatHistory = messages.reduce((acc: any[], msg, i) => {
          if (msg.role === 'user' && messages[i + 1]?.role === 'ai') {
            acc.push({ question: msg.content, answer: messages[i + 1].content });
          }
          return acc;
        }, []);

        const result = await contextualFollowUp({ 
          question: userMessage, 
          chatHistory 
        });
        aiResponse = result.answer;
      }

      setMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', content: "I'm sorry, I encountered an error while searching for information. Please try again later." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const resetChat = () => {
    setMessages([]);
    setInput('');
  };

  return (
    <div className="flex flex-col h-screen max-h-screen">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-md border-b sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="bg-primary p-2 rounded-lg text-white">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="font-headline font-bold text-lg tracking-tight">VentureMind AI</h1>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Startup Intelligence</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={resetChat} className="text-muted-foreground hover:text-primary">
          <PlusCircle size={18} className="mr-2" />
          New Chat
        </Button>
      </header>

      {/* Messages Area */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto custom-scrollbar bg-[#F0F3F4]/50 p-4 md:p-8"
      >
        <div className="max-w-3xl mx-auto w-full">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
              <div className="bg-white p-6 rounded-2xl shadow-xl mb-6 inline-block">
                <Sparkles className="text-primary w-12 h-12" />
              </div>
              <h2 className="text-3xl font-headline font-extrabold text-foreground mb-4">
                Accelerate Your Startup Journey
              </h2>
              <p className="text-muted-foreground max-w-lg mb-8 text-lg">
                Ask me anything about the startup industry—from market trends and funding to operational scaling. I browse the web in real-time to give you exact answers.
              </p>
              <SuggestedPrompts onSelect={(prompt) => {
                setInput(prompt);
                // Allow state update to finish before submitting
                setTimeout(() => handleSubmit(), 50);
              }} />
            </div>
          ) : (
            <div className="flex flex-col pb-12">
              {messages.map((msg, idx) => (
                <ChatBubble key={idx} role={msg.role} content={msg.content} />
              ))}
              {isLoading && <TypingIndicator />}
            </div>
          )}
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t p-4 md:p-6">
        <div className="max-w-3xl mx-auto relative">
          <form onSubmit={handleSubmit} className="relative">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question about startups..."
              className="min-h-[60px] max-h-[200px] w-full pr-14 py-4 rounded-xl border-border focus-visible:ring-primary bg-muted/30 resize-none overflow-y-auto"
              rows={1}
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isLoading}
              className="absolute right-2 bottom-2 h-10 w-10 rounded-lg p-0 bg-primary hover:bg-primary/90 transition-all shadow-sm"
            >
              <Send size={18} className="text-white" />
            </Button>
          </form>
          <p className="text-[10px] text-center text-muted-foreground mt-3">
            VentureMind AI can make mistakes. Consider checking important information.
          </p>
        </div>
      </footer>
    </div>
  );
}