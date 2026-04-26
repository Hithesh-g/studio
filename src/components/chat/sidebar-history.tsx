"use client"

import React from 'react';
import { useCollection, useMemoFirebase, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { MessageSquare, Plus, LogOut, Sparkles, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';

interface SidebarHistoryProps {
  userId: string;
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
}

export function SidebarHistory({ userId, activeConversationId, onSelectConversation, onNewChat }: SidebarHistoryProps) {
  const auth = useAuth();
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
      <div className="p-4 border-b bg-muted/10">
        <div className="flex items-center gap-2 mb-6">
          <div className="bg-primary p-2 rounded-xl text-white shadow-md">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">VentureMind</h1>
            <p className="text-[10px] text-primary font-bold uppercase tracking-tighter">Pro Advisor</p>
          </div>
        </div>
        
        <Button onClick={onNewChat} className="w-full justify-start gap-2 shadow-sm" variant="default">
          <Plus size={18} />
          New Startup Session
        </Button>
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 px-3 mb-3">
            <Clock size={14} className="text-muted-foreground" />
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Recent Intelligence</h2>
          </div>
          
          {isLoading ? (
            <div className="px-3 py-4 space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-10 bg-muted/40 animate-pulse rounded-lg" />
              ))}
            </div>
          ) : conversations && conversations.length > 0 ? (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={cn(
                  "w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-start gap-3 group",
                  activeConversationId === conv.id 
                    ? "bg-primary/10 text-primary font-medium" 
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                <MessageSquare size={16} className={cn("mt-0.5 shrink-0", activeConversationId === conv.id ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                <span className="truncate">{conv.title || 'Untitled Session'}</span>
              </button>
            ))
          ) : (
            <div className="text-xs text-muted-foreground px-3 py-8 text-center bg-muted/20 rounded-xl mx-2 border border-dashed border-muted-foreground/20">
              <p className="font-medium mb-1">No History Yet</p>
              <p>Your expert consultations will be stored here for easy access.</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t mt-auto bg-muted/5">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/5"
          onClick={() => signOut(auth)}
        >
          <LogOut size={18} className="mr-2" />
          Terminate Session
        </Button>
      </div>
    </aside>
  );
}
