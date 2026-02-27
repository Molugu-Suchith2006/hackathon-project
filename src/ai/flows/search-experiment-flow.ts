'use server';
/**
 * @fileOverview An AI agent that searches for and generates a science experiment protocol.
 * Includes safety and ethics filtering for prohibited substances.
 *
 * - searchExperiment - A function that handles the experiment generation process.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SearchExperimentInputSchema = z.object({
  query: z.string().describe('The name or description of the experiment to search for.'),
});

const SearchExperimentOutputSchema = z.object({
  isProhibited: z.boolean().describe('Whether the experiment is dangerous, unethical, or prohibited by government/lab norms.'),
  prohibitedReason: z.string().optional().describe('The reason why the experiment is prohibited (if applicable).'),
  isNotFound: z.boolean().describe('Whether the query is NOT a science experiment or completely unrelated to laboratory work.'),
  title: z.string().describe('Clear title of the experiment.'),
  requiredChemicals: z.array(z.object({
    name: z.string(),
    formula: z.string(),
    color: z.string().describe('Hex color code representing the chemical.'),
  })).describe('List of all chemicals needed for the experiment.'),
  steps: z.array(z.string()).describe('Step-by-step instructions. FORMAT MUST BE EXACTLY: "Select [Chemical Name] and click [beaker-01 or beaker-02]"'),
  expectedResult: z.string().describe('Scientific observation expected at the end.'),
});

export async function searchExperiment(input: z.infer<typeof SearchExperimentInputSchema>) {
  return searchExperimentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'searchExperimentPrompt',
  input: { schema: SearchExperimentInputSchema },
  output: { schema: SearchExperimentOutputSchema },
  prompt: `You are an expert Science Curriculum Designer and Safety Officer. 
The user wants to perform an experiment related to: "{{{query}}}".

SAFETY & RELEVANCE RULES:
1. If the query is completely unrelated to science experiments (e.g., cooking, gaming, random facts), you MUST set 'isNotFound' to true.
2. If the query is for something illegal, highly dangerous (e.g., explosives, lethal toxins), or unethical, you MUST set 'isProhibited' to true and provide a warning in 'prohibitedReason'.
3. If 'isNotFound' or 'isProhibited' is true, do NOT provide any steps or chemical details.

PROTOCOL RULES (If valid experiment):
1. Max 5 steps.
2. Steps MUST use the exact string format: "Select [Chemical Name] and click [beaker-01 or beaker-02]".
3. The [Chemical Name] in the steps MUST match one of the names in your requiredChemicals list EXACTLY (case-sensitive).
4. You MUST include EVERY chemical mentioned in your steps in the requiredChemicals list.
5. The containers available are ONLY "beaker-01" and "beaker-02".
6. Use distinct hex colors for different chemicals.

Example Step: "Select Hydrochloric Acid and click beaker-01"`,
});

const searchExperimentFlow = ai.defineFlow(
  {
    name: 'searchExperimentFlow',
    inputSchema: SearchExperimentInputSchema,
    outputSchema: SearchExperimentOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
