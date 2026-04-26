"use client"

import React from 'react';
import { cn } from '@/lib/utils';
import { Bot, User } from 'lucide-react';

interface ChatBubbleProps {
  role: 'user' | 'ai';
  content: string;
}

export function ChatBubble({ role, content }: ChatBubbleProps) {
  const isAI = role === 'ai';

  return (
    <div className={cn(
      "flex w-full gap-3 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300",
      !isAI && "flex-row-reverse"
    )}>
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
        isAI ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
      )}>
        {isAI ? <Bot size={18} /> : <User size={18} />}
      </div>
      
      <div className={cn(
        "max-w-[80%] px-4 py-3 shadow-sm",
        isAI ? "chat-bubble-ai" : "chat-bubble-user"
      )}>
        <div className="prose prose-sm dark:prose-invert break-words text-sm leading-relaxed">
          {content.split('\n').map((line, i) => (
            <p key={i} className={cn(i > 0 && "mt-2")}>
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex w-full gap-3 mb-6 animate-in fade-in duration-300">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center">
        <Bot size={18} />
      </div>
      <div className="chat-bubble-ai px-5 py-3 flex items-center gap-1">
        <span className="w-1.5 h-1.5 bg-accent rounded-full animate-typing" style={{ animationDelay: '0s' }} />
        <span className="w-1.5 h-1.5 bg-accent rounded-full animate-typing" style={{ animationDelay: '0.2s' }} />
        <span className="w-1.5 h-1.5 bg-accent rounded-full animate-typing" style={{ animationDelay: '0.4s' }} />
      </div>
    </div>
  );
}