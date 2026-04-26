"use client"

import React from 'react';
import { TrendingUp, Rocket, Lightbulb, Zap } from 'lucide-react';

const SUGGESTIONS = [
  {
    title: "Funding Trends",
    prompt: "What are the latest funding trends for AI startups in 2024?",
    icon: <TrendingUp className="text-primary" size={20} />
  },
  {
    title: "SaaS Scaling",
    prompt: "Give me a step-by-step guide on scaling a B2B SaaS startup.",
    icon: <Rocket className="text-accent" size={20} />
  },
  {
    title: "MVP Ideas",
    prompt: "What are some disruptive fintech startup ideas for emerging markets?",
    icon: <Lightbulb className="text-yellow-500" size={20} />
  },
  {
    title: "Burn Rate",
    prompt: "How should a seed-stage startup manage its burn rate effectively?",
    icon: <Zap className="text-orange-500" size={20} />
  }
];

interface SuggestedPromptsProps {
  onSelect: (prompt: string) => void;
}

export function SuggestedPrompts({ onSelect }: SuggestedPromptsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl mx-auto mt-8">
      {SUGGESTIONS.map((s, i) => (
        <button
          key={i}
          onClick={() => onSelect(s.prompt)}
          className="flex items-start gap-3 p-4 bg-white hover:bg-muted/50 border border-border rounded-xl text-left transition-all hover:shadow-md active:scale-[0.98]"
        >
          <div className="mt-0.5">{s.icon}</div>
          <div>
            <h4 className="font-semibold text-sm text-foreground">{s.title}</h4>
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{s.prompt}</p>
          </div>
        </button>
      ))}
    </div>
  );
}