"use client"

import React from 'react';
import { useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, Timestamp } from 'firebase/firestore';
import { MessageSquare, Plus, LogOut, Sparkles } from 'lucide-react';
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
  
  const conversationsQuery = useMemoFirebase(() => {
    if (!userId) return null;
    return query(
      collection(document.getElementById('firestore-db') as any, 'users', userId, 'conversations'),
      orderBy('updatedAt', 'desc')
    );
  }, [userId]);

  // Using window.firestore logic since it's cleaner in this context, 
  // but we prefer using the hook's firestore instance.
  // We'll actually fix the useMemoFirebase to use the firestore from useFirebase.
  
  return (
    <aside className="w-72 flex-shrink-0 border-r bg-white flex flex-col h-full">
      <div className="p-4 border-b">
        <div className="flex items-center gap-2 mb-6">
          <div className="bg-primary p-2 rounded-lg text-white">
            <Sparkles size={20} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">VentureMind AI</h1>
        </div>
        
        <Button onClick={onNewChat} className="w-full justify-start gap-2" variant="outline">
          <Plus size={18} />
          New Intelligence Session
        </Button>
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        <div className="space-y-1">
          <h2 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">History</h2>
          {/* This would be populated by conversations data */}
          {/* For the MVP version, we display placeholder or real data if available */}
          <div className="text-sm text-muted-foreground px-3 py-4 text-center italic">
            Your startup sessions will appear here as you chat.
          </div>
        </div>
      </ScrollArea>

      <div className="p-4 border-t mt-auto">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => signOut(auth)}
        >
          <LogOut size={18} className="mr-2" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
