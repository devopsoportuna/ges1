
'use server';
/**
 * @fileOverview An AI flow to generate alert summaries for managers.
 *
 * - generateAlert - A function that creates a summary of invalidated records.
 * - GenerateAlertInput - The input type for the generateAlert function.
 * - GenerateAlertOutput - The return type for the generateAlert function.
 */

import { ai } from '@/ai/genkit';
import { InvalidatedRecord } from '@/lib/types';
import { z } from 'zod';

const InvalidatedRecordSchema = z.object({
  moduleId: z.enum(['Financial', 'Operational']),
  recordId: z.string(),
  invalidatedBy: z.string().email(),
  timestamp: z.string(),
  details: z.string(),
  signature: z.string(),
});

const GenerateAlertInputSchema = z.object({
  projectName: z.string().describe('The name of the project where the invalidations occurred.'),
  managerName: z.string().describe("The manager's name."),
  invalidatedRecords: z.array(InvalidatedRecordSchema).describe('A list of records that have been invalidated.'),
});
export type GenerateAlertInput = z.infer<typeof GenerateAlertInputSchema>;

const GenerateAlertOutputSchema = z.object({
  subject: z.string().describe("A concise email subject line for the alert."),
  body: z.string().describe("The full body of the email alert, formatted in Markdown."),
});
export type GenerateAlertOutput = z.infer<typeof GenerateAlertOutputSchema>;

export async function generateAlert(input: GenerateAlertInput): Promise<GenerateAlertOutput> {
  // In a real app, you might check if there are any records before calling the flow.
  if (input.invalidatedRecords.length === 0) {
    return {
      subject: `No new alerts for ${input.projectName}`,
      body: 'No invalidated records to report.',
    };
  }
  return generateAlertFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAlertPrompt',
  input: { schema: GenerateAlertInputSchema },
  output: { schema: GenerateAlertOutputSchema },
  prompt: `You are an intelligent assistant for the FinanceFlow platform. Your task is to generate a clear and professional email alert for a project manager about recently invalidated records in their project.

The manager's name is {{managerName}}.
The project is {{projectName}}.

Here are the records that were invalidated:
{{#each invalidatedRecords}}
- **Module:** {{moduleId}}
- **Record ID:** {{recordId}}
- **Invalidated By:** {{invalidatedBy}}
- **Timestamp:** {{timestamp}}
- **Details:** {{details}}
- **Signature:** {{signature}}
---
{{/each}}

Based on this information, generate an email draft with a clear subject line and a body formatted in Markdown. The tone should be professional and informative, highlighting the key details of each invalidation for the manager's review.
Address the manager directly in the email body.
`,
});

const generateAlertFlow = ai.defineFlow(
  {
    name: 'generateAlertFlow',
    inputSchema: GenerateAlertInputSchema,
    outputSchema: GenerateAlertOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
