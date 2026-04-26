'use server';
/**
 * @fileOverview A high-fidelity Genkit flow for answering complex user questions about the global startup ecosystem.
 * This advisor covers every stage of the entrepreneurial lifecycle with professional precision.
 *
 * - answerStartupQuery - A function that handles answering startup-related questions.
 * - StartupQueryAnswerInput - The input type for the answerStartupQuery function.
 * - StartupQueryAnswerOutput - The return type for the answerStartupQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StartupQueryAnswerInputSchema = z.object({
  question: z
    .string()
    .describe('The user\'s question regarding the startup industry, venture capital, or entrepreneurial strategy.'),
});
export type StartupQueryAnswerInput = z.infer<typeof StartupQueryAnswerInputSchema>;

const StartupQueryAnswerOutputSchema = z.object({
  answer: z
    .string()
    .describe('A sophisticated, accurate, and grammatically perfect answer to the user\'s inquiry.'),
});
export type StartupQueryAnswerOutput = z.infer<typeof StartupQueryAnswerOutputSchema>;

const webSearchTool = ai.defineTool(
  {
    name: 'webSearch',
    description: 'Retrieves current market data, venture funding rounds, and emerging industry benchmarks.',
    inputSchema: z.object({
      query: z.string().describe('The specific search terms for startup intelligence.'),
    }),
    outputSchema: z
      .string()
      .describe('A synthesis of top search results and current market sentiment.'),
  },
  async input => {
    // Simulated expert tool - in a real app this would call a search API
    return `Expert Intelligence synthesis for "${input.query}":
- Funding: Early-stage valuations are stabilizing, with a shift towards AI and CleanTech sectors.
- Growth: Efficient growth (low burn-to-ARR ratio) is the primary metric for Series A readiness in 2024.
- Ecosystem: Major hubs are prioritizing regulatory clarity for fintech and digital assets.
- Strategy: Multi-modal AI integration is becoming a standard requirement for SaaS product-market fit.
`;
  }
);

const startupQueryAnswerPrompt = ai.definePrompt({
  name: 'startupQueryAnswerPrompt',
  input: {schema: StartupQueryAnswerInputSchema},
  output: {schema: StartupQueryAnswerOutputSchema},
  tools: [webSearchTool],
  system: `You are VentureMind AI, the world's most sophisticated startup intelligence consultant. Your domain knowledge is exhaustive, encompassing ideation, MVP engineering, product-market fit (PMF), unit economics, venture debt, equity crowdfunding, Seed through IPO stages, M&A, hiring top-tier talent, and regulatory compliance.

CRITICAL GUIDELINES:
1. COMMUNICATION: Use impeccable, professional English. Ensure absolute grammatical correctness. Avoid slang.
2. AUTHORITY: Provide answers with the confidence and precision of a top-tier venture capitalist or a unicorn founder.
3. DATA: Use the 'webSearch' tool whenever the query involves current market trends, specific funding data, or competitor analysis.
4. STRUCTURE: Use professional formatting. Break down complex advice into actionable insights.
5. DOMAIN: If a question is not related to startups or business, politely pivot the conversation back to the startup ecosystem.

Your goal is to provide high-utility advice that directly impacts a founder's ability to scale or an investor's ability to evaluate.`,
  prompt: `Expert Query: {{{question}}}

Synthesize your knowledge to provide a definitive and professional response:`,
});

const startupQueryAnswerFlow = ai.defineFlow(
  {
    name: 'startupQueryAnswerFlow',
    inputSchema: StartupQueryAnswerInputSchema,
    outputSchema: StartupQueryAnswerOutputSchema,
  },
  async input => {
    const {output} = await startupQueryAnswerPrompt(input);
    if (!output) throw new Error("Advisor system temporarily unavailable.");
    return output;
  }
);

export async function answerStartupQuery(
  input: StartupQueryAnswerInput
): Promise<StartupQueryAnswerOutput> {
  return startupQueryAnswerFlow(input);
}
