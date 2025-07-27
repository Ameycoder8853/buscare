'use server';

/**
 * @fileOverview Summarizes maintenance logs for a specific bus and flags potential recurring issues.
 *
 * - summarizeMaintenanceLogs - A function that handles the summarization process.
 * - SummarizeMaintenanceLogsInput - The input type for the summarizeMaintenanceLogs function.
 * - SummarizeMaintenanceLogsOutput - The return type for the summarizeMaintenanceLogs function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeMaintenanceLogsInputSchema = z.object({
  busNumber: z.string().describe('The bus number to summarize logs for.'),
  maintenanceLogs: z.string().describe('The maintenance logs for the bus.'),
});
export type SummarizeMaintenanceLogsInput = z.infer<typeof SummarizeMaintenanceLogsInputSchema>;

const SummarizeMaintenanceLogsOutputSchema = z.object({
  summary: z.string().describe('A summary of the maintenance logs.'),
  recurringIssues: z.string().describe('Any recurring issues or patterns identified.'),
});
export type SummarizeMaintenanceLogsOutput = z.infer<typeof SummarizeMaintenanceLogsOutputSchema>;

export async function summarizeMaintenanceLogs(input: SummarizeMaintenanceLogsInput): Promise<SummarizeMaintenanceLogsOutput> {
  return summarizeMaintenanceLogsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeMaintenanceLogsPrompt',
  input: {schema: SummarizeMaintenanceLogsInputSchema},
  output: {schema: SummarizeMaintenanceLogsOutputSchema},
  prompt: `You are a maintenance manager. You are responsible for summarizing maintenance logs for a specific bus and flagging potential recurring issues or patterns.

  Bus Number: {{{busNumber}}}
  Maintenance Logs: {{{maintenanceLogs}}}

  Summary:
  Recurring Issues:
  `,
});

const summarizeMaintenanceLogsFlow = ai.defineFlow(
  {
    name: 'summarizeMaintenanceLogsFlow',
    inputSchema: SummarizeMaintenanceLogsInputSchema,
    outputSchema: SummarizeMaintenanceLogsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
