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

/**
 * Defines a tool for performing web searches.
 * In a real application, this would integrate with a web search API.
 * For this implementation, it returns mock search results.
 */
const webSearchTool = ai.defineTool(
  {
    name: 'webSearch',
    description: 'Performs a web search to find current and relevant information.',
    inputSchema: z.object({
      query: z.string().describe('The search query to be executed.'),
    }),
    outputSchema: z
      .string()
      .describe('The concatenated text content of the top search results.'),
  },
  async input => {
    // In a production environment, this would call a real web search API (e.g., Google Search API)
    // to fetch up-to-date information. For this example, we return a mock string.
    console.log(`Mocking web search for: ${input.query}`);
    return `Mock Search Results for "${input.query}":
- Article: "2024 Startup Funding Trends: AI Dominates, SaaS Still Strong"
  Content Snippet: "AI startups continue to attract significant investment, with a focus on practical applications and profitability. SaaS models are evolving, showing resilience despite market fluctuations."
- Report: "Challenges for Seed-Stage Startups in a Volatile Economy"
  Content Snippet: "Key challenges include securing initial funding, achieving product-market fit rapidly, and navigating a competitive talent landscape. Burn rate management is critical."
- News: "Emerging Technologies Impacting the Startup Ecosystem"
  Content Snippet: "Quantum computing, sustainable tech, and advanced biotech are areas seeing increased venture capital interest, paving the way for new disruptive startups."
`;
  }
);

const startupQueryAnswerPrompt = ai.definePrompt({
  name: 'startupQueryAnswerPrompt',
  input: {schema: StartupQueryAnswerInputSchema},
  output: {schema: StartupQueryAnswerOutputSchema},
  tools: [webSearchTool],
  prompt: `You are an expert AI assistant specialized in the startup industry. Your goal is to provide concise, accurate, and up-to-date answers to user questions.

When answering, always prioritize information obtained through web searches. If you need current or specific information, use the 'webSearch' tool with an appropriate query.

User Question: {{{question}}}

Synthesize information from any search results to form a clear and direct answer. Focus on providing the most exact and relevant details found. If the question can be answered directly from common knowledge or if the web search returns no relevant results, state your answer based on your knowledge.`,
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
