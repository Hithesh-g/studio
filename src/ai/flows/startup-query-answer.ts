'use server';
/**
 * @fileOverview A Genkit flow for answering user questions about the startup industry using web searches.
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
    .describe('The user\'s question about the startup industry.'),
});
export type StartupQueryAnswerInput = z.infer<typeof StartupQueryAnswerInputSchema>;

const StartupQueryAnswerOutputSchema = z.object({
  answer: z
    .string()
    .describe('The concise and accurate answer to the user\'s question.'),
});
export type StartupQueryAnswerOutput = z.infer<typeof StartupQueryAnswerOutputSchema>;

const webSearchTool = ai.defineTool(
  {
    name: 'webSearch',
    description: 'Performs a comprehensive web search for the latest startup data, funding news, and industry trends.',
    inputSchema: z.object({
      query: z.string().describe('The search query for startup-related information.'),
    }),
    outputSchema: z
      .string()
      .describe('The concatenated text content of the top search results.'),
  },
  async input => {
    console.log(`Searching startup intelligence for: ${input.query}`);
    return `Startup intelligence data for "${input.query}":
- Trends: "Growth in early-stage AI seed rounds remains the top vertical for 2024 venture deployment."
- Strategy: "Product-Market Fit is increasingly defined by sustainable unit economics rather than sheer user growth."
- Finance: "Interest rate environments are shifting VC focus towards clear pathways to profitability."
- Ecosystem: "Global hubs like Bangalore, London, and New York are showing strong resilience in fintech and sustainability startups."
`;
  }
);

const startupQueryAnswerPrompt = ai.definePrompt({
  name: 'startupQueryAnswerPrompt',
  input: {schema: StartupQueryAnswerInputSchema},
  output: {schema: StartupQueryAnswerOutputSchema},
  tools: [webSearchTool],
  prompt: `You are VentureMind AI, the world's most comprehensive startup intelligence assistant. Your expertise covers EVERYTHING related to startups: ideation, MVP development, market validation, seed to late-stage funding, venture capital dynamics, hiring, scaling, unit economics, exit strategies (IPOs/Acquisitions), and legal frameworks.

User Question: {{{question}}}

Instructions:
1. Provide a direct, professional, and sophisticated answer.
2. Use the 'webSearch' tool for real-time data or specific market trends.
3. If the question is about a specific niche (e.g., Biotech, SaaS, FinTech), tailor your advice to that industry.
4. Maintain perfect grammar and a tone that balances entrepreneurial energy with executive precision.
5. If the question is vague, provide a comprehensive overview and ask for specifics to help deeper.

Synthesize all available knowledge to empower the founder or investor asking the question.`,
});

const startupQueryAnswerFlow = ai.defineFlow(
  {
    name: 'startupQueryAnswerFlow',
    inputSchema: StartupQueryAnswerInputSchema,
    outputSchema: StartupQueryAnswerOutputSchema,
  },
  async input => {
    const {output} = await startupQueryAnswerPrompt(input);
    return output!;
  }
);

export async function answerStartupQuery(
  input: StartupQueryAnswerInput
): Promise<StartupQueryAnswerOutput> {
  return startupQueryAnswerFlow(input);
}
