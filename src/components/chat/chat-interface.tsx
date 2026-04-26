
"use client"

import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Menu, ArrowRight, Zap, Lightbulb, Rocket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ChatBubble, TypingIndicator } from './chat-bubble';
import { SuggestedPrompts } from './suggested-prompts';
import { SidebarHistory } from './sidebar-history';
import { answerStartupQuery } from '@/ai/flows/startup-query-answer';
import { contextualFollowUp } from '@/ai/flows/contextual-follow-up';
import { useUser, useFirestore, useCollection, useMemoFirebase, useAuth } from '@/firebase';
import { doc, collection, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { signInAnonymously } from 'firebase/auth';

type Message = {
  role: 'user' | 'ai';
  content: string;
};

export function ChatInterface() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Auto-initialize anonymous session if not authenticated
  useEffect(() => {
    if (!isUserLoading && !user) {
      signInAnonymously(auth).catch(err => console.error("Session initialization failed:", err));
    }
  }, [user, isUserLoading, auth]);

  // Memoize query for messages in the active conversation
  const messagesQuery = useMemoFirebase(() => {
    if (!user || !activeConversationId || !db) return null;
    return query(
      collection(db, 'users', user.uid, 'conversations', activeConversationId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [user, activeConversationId, db]);

  const { data: storedMessages } = useCollection(messagesQuery);

  // Update local messages state when stored messages load
  useEffect(() => {
    if (storedMessages) {
      setMessages(storedMessages.map(m => ({
        role: m.senderType === 'user' ? 'user' : 'ai',
        content: m.content
      })));
    }
  }, [storedMessages]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  if (isUserLoading || !user) return (
    <div className="h-screen flex flex-col items-center justify-center bg-background gap-4">
      <div className="bg-primary/20 p-4 rounded-full animate-pulse">
        <Sparkles className="text-primary w-8 h-8" />
      </div>
      <p className="font-medium text-muted-foreground animate-pulse tracking-widest uppercase text-xs">Initializing Advisor Core...</p>
    </div>
  );

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Optimistically update UI if starting a new chat
    if (!activeConversationId) {
      setMessages([{ role: 'user', content: userMessage }]);
    }
    
    setIsLoading(true);

    try {
      let aiResponse: string;
      let conversationId = activeConversationId;

      if (!conversationId) {
        // Create new conversation
        const convRef = doc(collection(db, 'users', user.uid, 'conversations'));
        conversationId = convRef.id;
        setActiveConversationId(conversationId);
        
        setDocumentNonBlocking(convRef, {
          id: convRef.id,
          userId: user.uid,
          title: userMessage.slice(0, 40) + (userMessage.length > 40 ? '...' : ''),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, { merge: true });

        const result = await answerStartupQuery({ question: userMessage });
        aiResponse = result.answer;
      } else {
        // Use existing conversation history for context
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

        // Update conversation timestamp
        setDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', conversationId), {
          updatedAt: serverTimestamp(),
        }, { merge: true });
      }

      // Save user message to Firestore
      const userMsgRef = doc(collection(db, 'users', user.uid, 'conversations', conversationId, 'messages'));
      setDocumentNonBlocking(userMsgRef, {
        id: userMsgRef.id,
        conversationId: conversationId,
        senderType: 'user',
        content: userMessage,
        timestamp: serverTimestamp(),
      }, { merge: true });

      // Save AI response to Firestore
      const aiMsgRef = doc(collection(db, 'users', user.uid, 'conversations', conversationId, 'messages'));
      setDocumentNonBlocking(aiMsgRef, {
        id: aiMsgRef.id,
        conversationId: conversationId,
        senderType: 'ai',
        content: aiResponse,
        timestamp: serverTimestamp(),
      }, { merge: true });

      if (!activeConversationId) {
        setMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage = "I apologize, but I encountered a technical challenge while processing your request. Please ensure your query is specific to the startup domain and try again.";
      setMessages(prev => [...prev, { role: 'ai', content: errorMessage }]);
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

  const handleSelectConversation = (id: string) => {
    setActiveConversationId(id);
    setIsLoading(false);
  };

  return (
    <div className="flex h-screen bg-[#F8FAFB]">
      {isSidebarOpen && (
        <SidebarHistory 
          userId={user.uid} 
          activeConversationId={activeConversationId}
          onSelectConversation={handleSelectConversation}
          onNewChat={resetChat}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center justify-between px-6 py-4 bg-white border-b shadow-sm z-10">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-muted-foreground hover:text-primary">
              <Menu size={20} />
            </Button>
            <div className="hidden sm:block">
              <h1 className="font-bold text-base leading-tight">Advisor Intelligence</h1>
              <p className="text-[10px] uppercase tracking-widest text-primary font-bold">Expert Mode Active</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-xs font-semibold text-foreground">Guest Session</span>
              <span className="text-[9px] text-muted-foreground uppercase tracking-widest">Premium Insights Enabled</span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-md">
              <Zap size={18} fill="currentColor" />
            </div>
          </div>
        </header>

        <main 
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8"
        >
          <div className="max-w-4xl mx-auto w-full">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4 animate-in fade-in duration-700">
                <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl mb-8 relative border border-muted/20">
                  <VentureLogo className="w-16 h-16 text-primary" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full animate-pulse shadow-sm" />
                </div>
                <h2 className="text-4xl font-black text-foreground mb-4 tracking-tight">
                  VentureMind AI
                </h2>
                <p className="text-muted-foreground max-w-xl mb-12 text-lg leading-relaxed font-medium">
                  The definitive source for startup intelligence. Ask anything from seed funding mechanics to global market expansion.
                </p>
                <SuggestedPrompts onSelect={(prompt) => {
                  setInput(prompt);
                  setTimeout(() => handleSubmit(), 50);
                }} />
              </div>
            ) : (
              <div className="flex flex-col pb-12 space-y-2">
                {messages.map((msg, idx) => (
                  <ChatBubble key={idx} role={msg.role} content={msg.content} />
                ))}
                {isLoading && <TypingIndicator />}
              </div>
            )}
          </div>
        </main>

        <footer className="bg-white border-t p-4 md:p-6 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <div className="max-w-4xl mx-auto relative">
            <form onSubmit={handleSubmit} className="relative group">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about burn rates, pitch decks, or market validation..."
                className="min-h-[75px] max-h-[250px] w-full pr-16 py-5 rounded-2xl border-muted bg-muted/20 focus-visible:ring-primary focus-visible:bg-white transition-all resize-none shadow-inner font-medium"
                rows={1}
              />
              <Button 
                type="submit" 
                disabled={!input.trim() || isLoading}
                className="absolute right-3 bottom-3 h-12 w-12 rounded-2xl p-0 bg-primary hover:bg-primary/90 transition-all shadow-lg active:scale-95 disabled:opacity-50"
              >
                <ArrowRight size={22} className="text-white" />
              </Button>
            </form>
            <div className="flex justify-center items-center gap-6 mt-4 opacity-60">
              <span className="text-[10px] uppercase font-bold tracking-tighter flex items-center gap-1.5">
                <Rocket size={10} className="text-primary" /> Strategy Engine
              </span>
              <span className="text-[10px] uppercase font-bold tracking-tighter flex items-center gap-1.5">
                <Lightbulb size={10} className="text-accent" /> Market Logic
              </span>
              <span className="text-[10px] uppercase font-bold tracking-tighter flex items-center gap-1.5">
                <Zap size={10} className="text-primary" fill="currentColor" /> Live Search
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

function VentureLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 15L15 35V65L50 85L85 65V35L50 15Z" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M50 35L30 45V55L50 65L70 55V45L50 35Z" fill="currentColor"/>
      <circle cx="50" cy="50" r="10" stroke="white" strokeWidth="4"/>
    </svg>
  );
}
