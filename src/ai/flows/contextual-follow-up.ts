'use server';
/**
 * @fileOverview This file implements a Genkit flow for handling contextual follow-up questions
 * in the VentureMind AI chatbot, allowing the AI to maintain conversation flow.
 *
 * - contextualFollowUp - A function that processes a user's question with conversation history.
 * - ContextualFollowUpInput - The input type for the contextualFollowUp function.
 * - ContextualFollowUpOutput - The return type for the contextualFollowUp function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ContextualFollowUpInputSchema = z.object({
  question: z.string().describe('The user\'s current question.'),
  chatHistory: z
    .array(
      z.object({
        question: z.string().describe('A previous question asked by the user.'),
        answer: z.string().describe('A previous answer provided by the AI.'),
      })
    )
    .optional()
    .describe('An array of previous question-answer pairs in the conversation.'),
});
export type ContextualFollowUpInput = z.infer<typeof ContextualFollowUpInputSchema>;

const ContextualFollowUpOutputSchema = z.object({
  answer: z.string().describe('The AI\'s contextual answer to the user\'s question.'),
});
export type ContextualFollowUpOutput = z.infer<typeof ContextualFollowUpOutputSchema>;

export async function contextualFollowUp(input: ContextualFollowUpInput): Promise<ContextualFollowUpOutput> {
  return contextualFollowUpFlow(input);
}

const contextualFollowUpPrompt = ai.definePrompt({
  name: 'contextualFollowUpPrompt',
  input: { schema: ContextualFollowUpInputSchema },
  output: { schema: ContextualFollowUpOutputSchema },
  system: `You are VentureMind AI, an expert chatbot specializing in the startup industry. Your role is to answer questions accurately and concisely, utilizing your ability to browse the web for the most current information. Always consider the conversation history to understand the user's intent and provide relevant follow-up answers.

Here is the conversation history so far:
{{#if chatHistory}}
  {{#each chatHistory}}
    User: {{{question}}}
    AI: {{{answer}}}
  {{/each}}
{{else}}
  (No previous conversation history)
{{/if}}

`,
  prompt: `Considering the conversation history and your ability to browse the web for current information, please provide an exact and relevant answer to the following question:
User: {{{question}}}
AI: `,
});

const contextualFollowUpFlow = ai.defineFlow(
  {
    name: 'contextualFollowUpFlow',
    inputSchema: ContextualFollowUpInputSchema,
    outputSchema: ContextualFollowUpOutputSchema,
  },
  async (input) => {
    const { output } = await contextualFollowUpPrompt(input);
    if (!output) {
      throw new Error('Failed to get a response from the AI.');
    }
    return output;
  }
);
