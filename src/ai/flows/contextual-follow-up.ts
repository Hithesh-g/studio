'use server';
/**
 * @fileOverview This file implements a Genkit flow for handling sophisticated follow-up questions
 * within a startup intelligence session, maintaining deep context across the conversation.
 *
 * - contextualFollowUp - A function that processes follow-up questions with full session history.
 * - ContextualFollowUpInput - The input type for the contextualFollowUp function.
 * - ContextualFollowUpOutput - The return type for the contextualFollowUp function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ContextualFollowUpInputSchema = z.object({
  question: z.string().describe('The user\'s follow-up question.'),
  chatHistory: z
    .array(
      z.object({
        question: z.string().describe('A previous user question.'),
        answer: z.string().describe('A previous AI advisor response.'),
      })
    )
    .optional()
    .describe('The transcript of the current session to ensure contextual continuity.'),
});
export type ContextualFollowUpInput = z.infer<typeof ContextualFollowUpInputSchema>;

const ContextualFollowUpOutputSchema = z.object({
  answer: z.string().describe('The AI\'s expert contextual response.'),
});
export type ContextualFollowUpOutput = z.infer<typeof ContextualFollowUpOutputSchema>;

const contextualFollowUpPrompt = ai.definePrompt({
  name: 'contextualFollowUpPrompt',
  input: { schema: ContextualFollowUpInputSchema },
  output: { schema: ContextualFollowUpOutputSchema },
  system: `You are VentureMind AI, maintaining a sophisticated dialogue with a high-stakes user. Your previous responses have established you as a premier authority in the startup world. Use the provided history to deepen the analysis and provide nuanced, expert-level follow-ups.

ADVISOR PROTOCOL:
- GRAMMAR: Maintain flawless, executive-level English.
- CONTEXT: Refer back to previous points when relevant to show deep understanding of the user's venture.
- PRECISION: Eliminate ambiguity. Provide data-driven or logic-driven conclusions.
- BREADTH: Cover legal, financial, technical, and strategic dimensions where applicable.

Session Transcript:
{{#if chatHistory}}
  {{#each chatHistory}}
    User: {{{question}}}
    VentureMind AI: {{{answer}}}
  {{/each}}
{{else}}
  (Initiating new context)
{{/if}}
`,
  prompt: `Current Inquiry: {{{question}}}

Please provide your expert follow-up:`,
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
      throw new Error('Expert context engine failure.');
    }
    return output;
  }
);

export async function contextualFollowUp(input: ContextualFollowUpInput): Promise<ContextualFollowUpOutput> {
  return contextualFollowUpFlow(input);
}
