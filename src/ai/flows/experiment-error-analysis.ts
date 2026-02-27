'use server';
/**
 * @fileOverview An AI agent that analyzes experiment session logs and a final image
 * to verify if the physical result matches the virtual protocol, providing detailed scoring.
 *
 * - analyzeExperimentErrors - A function that handles the experiment error analysis process.
 * - AnalyzeExperimentErrorsInput - The input type for the analyzeExperimentErrors function.
 * - AnalyzeExperimentErrorsOutput - The return type for the analyzeExperimentErrors function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AnalyzeExperimentErrorsInputSchema = z.object({
  sessionLog: z
    .array(z.string())
    .describe('An array of user actions performed during the experiment session.'),
  finalImage:
    z.string().describe(
      "A photo of the final solution/setup, as a data URI that must include a MIME type and use Base64 encoding."
    ),
  expectedOutcome: z.string().describe('The expected scientific result for comparison.'),
});
export type AnalyzeExperimentErrorsInput = z.infer<
  typeof AnalyzeExperimentErrorsInputSchema
>;

const AnalyzeExperimentErrorsOutputSchema = z.object({
  status: z
    .enum(['MATCH', 'MISMATCH'])
    .describe('Whether the image matches the virtual experiment output.'),
  error_step: z
    .string()
    .describe('The description of the mistake found.'),
  recovery_advice: z
    .string()
    .describe('Detailed advice on how to recover or prevent this error.'),
  score: z.number().min(0).max(100).describe('Overall lab grade (0-100).'),
  metrics: z.object({
    command_adherence: z.number().describe('How well they followed the protocol steps.'),
    precision: z.number().describe('Accuracy in targeting containers and chemicals.'),
    spontaneity: z.number().describe('Confidence and flow in execution (speed vs accuracy).'),
    scientific_accuracy: z.number().describe('How close the final photo is to the expected result.'),
  }).describe('Detailed performance parameters.'),
  reset_step_index: z.number().describe('The step index (0-based) where the user should restart from if a MISMATCH occurs.'),
});
export type AnalyzeExperimentErrorsOutput = z.infer<
  typeof AnalyzeExperimentErrorsOutputSchema
>;

export async function analyzeExperimentErrors(
  input: AnalyzeExperimentErrorsInput
): Promise<AnalyzeExperimentErrorsOutput> {
  return experimentErrorAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'experimentErrorAnalysisPrompt',
  input: { schema: AnalyzeExperimentErrorsInputSchema },
  output: { schema: AnalyzeExperimentErrorsOutputSchema },
  prompt: `You are a strict, highly knowledgeable Lab Supervisor. 
You must evaluate the user's laboratory performance based on their virtual logs and a photo of their physical setup.

LOGS:
{{#each sessionLog}}
- {{{this}}}
{{/each}}

EXPECTED RESULT: {{{expectedOutcome}}}
ACTUAL PHOTO: {{media url=finalImage}}

EVALUATION CRITERIA:
1. Command Adherence: Did the user deviate from the protocol? (Look for [ERROR] entries in logs).
2. Precision: Did they hit the right containers every time?
3. Spontaneity: Did they perform the steps quickly but accurately? Long delays or many errors reduce this score.
4. Scientific Accuracy: Does the photo MATCH the expected result's properties (color, state, texture)?

SCORING RULES:
- If photo matches result but logs had many errors: Score capped at 70%.
- If photo MISMATCHES: Status MUST be MISMATCH, Score significantly reduced, and identify the exact reset_step_index (0-based).
- If everything is perfect: Status MATCH, Score 95-100%.

If MISMATCH, provide firm recovery advice explaining why the physical result looks wrong (e.g. "The solution is cloudy because you added the reagent too fast").`,
});

const experimentErrorAnalysisFlow = ai.defineFlow(
  {
    name: 'experimentErrorAnalysisFlow',
    inputSchema: AnalyzeExperimentErrorsInputSchema,
    outputSchema: AnalyzeExperimentErrorsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
