
"use client"

import React from 'react';
import { useCollection, useMemoFirebase, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { MessageSquare, Plus, Sparkles, Clock, LayoutGrid, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface SidebarHistoryProps {
  userId: string;
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
}

export function SidebarHistory({ userId, activeConversationId, onSelectConversation, onNewChat }: SidebarHistoryProps) {
  const db = useFirestore();
  
  const conversationsQuery = useMemoFirebase(() => {
    if (!userId || !db) return null;
    return query(
      collection(db, 'users', userId, 'conversations'),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
  }, [userId, db]);

  const { data: conversations, isLoading } = useCollection(conversationsQuery);
  
  return (
    <aside className="w-72 flex-shrink-0 border-r bg-white flex flex-col h-full shadow-sm">
      <div className="p-6 border-b bg-muted/5">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-primary p-2.5 rounded-2xl text-white shadow-xl">
            <VentureLogo className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight leading-none text-foreground">VentureMind</h1>
            <p className="text-[10px] text-primary font-bold uppercase tracking-widest mt-1">Intelligence Core</p>
          </div>
        </div>
        
        <Button onClick={onNewChat} className="w-full justify-start gap-3 h-12 rounded-2xl shadow-md transition-all hover:shadow-lg active:scale-95" variant="default">
          <Plus size={20} />
          New Chat
        </Button>
      </div>

      <ScrollArea className="flex-1 px-4 py-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-3 mb-4">
            <Clock size={14} className="text-muted-foreground/60" />
            <h2 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Consultation History</h2>
          </div>
          
          {isLoading ? (
            <div className="px-3 py-4 space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-12 bg-muted/30 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : conversations && conversations.length > 0 ? (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={cn(
                  "w-full text-left px-4 py-4 rounded-2xl text-sm transition-all flex items-start gap-3 group border border-transparent",
                  activeConversationId === conv.id 
                    ? "bg-primary/5 border-primary/20 text-primary font-bold" 
                    : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                )}
              >
                <MessageSquare size={16} className={cn("mt-0.5 shrink-0", activeConversationId === conv.id ? "text-primary" : "text-muted-foreground group-hover:text-primary")} />
                <span className="truncate leading-tight">{conv.title || 'Untitled Session'}</span>
              </button>
            ))
          ) : (
            <div className="text-xs text-muted-foreground px-4 py-12 text-center bg-muted/10 rounded-3xl mx-2 border-2 border-dashed border-muted-foreground/10">
              <p className="font-bold mb-1 text-foreground">Ready for Ideation</p>
              <p className="opacity-70">Your startup queries and insights will appear here.</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-6 border-t mt-auto bg-muted/5 space-y-3">
        <div className="flex items-center gap-3 px-3 py-2 opacity-50">
          <LayoutGrid size={16} />
          <span className="text-[10px] font-bold uppercase tracking-widest">Dashboard</span>
        </div>
        <div className="flex items-center gap-3 px-3 py-2 opacity-50">
          <Info size={16} />
          <span className="text-[10px] font-bold uppercase tracking-widest">Help & Docs</span>
        </div>
      </div>
    </aside>
  );
}

function VentureLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 15L15 35V65L50 85L85 65V35L50 15Z" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M50 35L30 45V55L50 65L70 55V45L50 35Z" fill="currentColor"/>
    </svg>
  );
}
