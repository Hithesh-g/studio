"use client"

import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ChatBubble, TypingIndicator } from './chat-bubble';
import { SuggestedPrompts } from './suggested-prompts';
import { SidebarHistory } from './sidebar-history';
import { answerStartupQuery } from '@/ai/flows/startup-query-answer';
import { contextualFollowUp } from '@/ai/flows/contextual-follow-up';
import { useUser, useFirestore } from '@/firebase';
import { doc, collection, serverTimestamp } from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { AuthView } from '@/components/auth/auth-view';

type Message = {
  role: 'user' | 'ai';
  content: string;
};

export function ChatInterface() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  if (isUserLoading) return <div className="h-screen flex items-center justify-center">Loading AI Core...</div>;
  if (!user) return <AuthView />;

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
        // First query in this session
        const result = await answerStartupQuery({ question: userMessage });
        aiResponse = result.answer;
        
        // Create conversation in Firestore
        if (user) {
          const convRef = doc(collection(db, 'users', user.uid, 'conversations'));
          setActiveConversationId(convRef.id);
          setDocumentNonBlocking(convRef, {
            id: convRef.id,
            userId: user.uid,
            title: userMessage.slice(0, 40),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }, { merge: true });

          // Save messages
          const msgRef1 = doc(collection(db, 'users', user.uid, 'conversations', convRef.id, 'messages'));
          setDocumentNonBlocking(msgRef1, {
            id: msgRef1.id,
            conversationId: convRef.id,
            senderType: 'user',
            content: userMessage,
            timestamp: serverTimestamp(),
          }, { merge: true });

          const msgRef2 = doc(collection(db, 'users', user.uid, 'conversations', convRef.id, 'messages'));
          setDocumentNonBlocking(msgRef2, {
            id: msgRef2.id,
            conversationId: convRef.id,
            senderType: 'ai',
            content: aiResponse,
            timestamp: serverTimestamp(),
          }, { merge: true });
        }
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

        // Update conversation history in background
        if (user && activeConversationId) {
          const msgRef1 = doc(collection(db, 'users', user.uid, 'conversations', activeConversationId, 'messages'));
          setDocumentNonBlocking(msgRef1, {
            id: msgRef1.id,
            conversationId: activeConversationId,
            senderType: 'user',
            content: userMessage,
            timestamp: serverTimestamp(),
          }, { merge: true });

          const msgRef2 = doc(collection(db, 'users', user.uid, 'conversations', activeConversationId, 'messages'));
          setDocumentNonBlocking(msgRef2, {
            id: msgRef2.id,
            conversationId: activeConversationId,
            senderType: 'ai',
            content: aiResponse,
            timestamp: serverTimestamp(),
          }, { merge: true });
        }
      }

      setMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', content: "I apologize, I encountered an issue while processing your startup query. Please try again." }]);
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
    setActiveConversationId(null);
  };

  return (
    <div className="flex h-screen bg-[#F0F3F4]">
      {isSidebarOpen && (
        <SidebarHistory 
          userId={user.uid} 
          activeConversationId={activeConversationId}
          onSelectConversation={() => {}} // History loading would be added here
          onNewChat={resetChat}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-md border-b sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:flex">
              <Menu size={20} />
            </Button>
            <div>
              <h1 className="font-bold text-lg leading-tight">Advisor Intelligence</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Real-time Startup Insights</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium">{user.email || 'Guest Explorer'}</p>
              <p className="text-[10px] text-muted-foreground">Expert Session</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs">
              {user.email?.[0].toUpperCase() || 'G'}
            </div>
          </div>
        </header>

        <main 
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8"
        >
          <div className="max-w-3xl mx-auto w-full">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
                <div className="bg-white p-6 rounded-2xl shadow-xl mb-6 inline-block">
                  <Sparkles className="text-primary w-12 h-12" />
                </div>
                <h2 className="text-3xl font-bold text-foreground mb-4">
                  Master the Startup Ecosystem
                </h2>
                <p className="text-muted-foreground max-w-lg mb-8 text-lg">
                  Get precise, data-driven answers on funding, scaling, product strategy, and market trends. VentureMind AI utilizes real-time intelligence to support your journey.
                </p>
                <SuggestedPrompts onSelect={(prompt) => {
                  setInput(prompt);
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

        <footer className="bg-white border-t p-4 md:p-6">
          <div className="max-w-3xl mx-auto relative">
            <form onSubmit={handleSubmit} className="relative">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about startups, funding, or scaling..."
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
              VentureMind AI provides high-fidelity startup advice but please verify critical financial details.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
