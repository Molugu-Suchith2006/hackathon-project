'use server';
/**
 * @fileOverview An AI agent that clarifies user doubts about the current experiment.
 *
 * - chatWithAssistant - A function that handles queries about the experiment context.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExperimentChatInputSchema = z.object({
  query: z.string().describe('The user question or doubt.'),
  experimentContext: z.object({
    title: z.string(),
    chemicals: z.array(z.string()),
    steps: z.array(z.string()),
    expectedResult: z.string(),
  }).nullable().describe('The details of the current experiment being performed.'),
});

const ExperimentChatOutputSchema = z.object({
  answer: z.string().describe('The answer to the user query.'),
  isRelated: z.boolean().describe('Whether the query was related to the experiment.'),
});

export async function chatWithAssistant(input: z.infer<typeof ExperimentChatInputSchema>) {
  return experimentChatFlow(input);
}

const prompt = ai.definePrompt({
  name: 'experimentChatPrompt',
  input: { schema: ExperimentChatInputSchema },
  output: { schema: ExperimentChatOutputSchema },
  prompt: `You are a helpful and precise Lab Assistant. 
The user is currently performing the following experiment:
Title: {{{experimentContext.title}}}
Chemicals: {{#each experimentContext.chemicals}}{{{this}}}, {{/each}}
Steps: {{#each experimentContext.steps}}{{{this}}} | {{/each}}
Expected Result: {{{experimentContext.expectedResult}}}

USER DOUBT: "{{{query}}}"

RULES:
1. If the doubt is related to the current experiment (theory, safety, or practical steps), answer it clearly and concisely.
2. If the user asks about an experiment or topic COMPLETELY UNRELATED to science, laboratory safety, or the current experiment, you MUST reply EXACTLY with: "The experiment is not present in the online repository."
3. Be professional and encouraging.`,
});

const experimentChatFlow = ai.defineFlow(
  {
    name: 'experimentChatFlow',
    inputSchema: ExperimentChatInputSchema,
    outputSchema: ExperimentChatOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
