
'use server';

/**
 * @fileOverview This file defines a Genkit flow to generate a maintenance schedule for a bus.
 *
 * It uses a prompt to instruct the LLM to create a maintenance schedule based on the bus's specifications and usage.
 * The flow takes bus details as input and returns a structured maintenance schedule.
 *
 * - generateMaintenanceSchedule - A function that generates the maintenance schedule.
 * - GenerateMaintenanceScheduleInput - The input type for the generateMaintenanceSchedule function.
 * - GenerateMaintenanceScheduleOutput - The return type for the generateMaintenanceSchedule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { format } from 'date-fns';

const GenerateMaintenanceScheduleInputSchema = z.object({
  busNumber: z.string().describe('The unique identifier for the bus.'),
  engineType: z.string().describe('The type of engine the bus uses (e.g., diesel, gasoline, electric).'),
  yearOfManufacturing: z.number().describe('The year the bus was manufactured.'),
  lastOilChange: z.string().describe('The date of the last oil change (YYYY-MM-DD).'),
  tireCondition: z.string().describe('The current condition of the tires (e.g., new, good, worn).'),
  insuranceExpiry: z.string().describe('The expiration date of the bus insurance policy (YYYY-MM-DD).'),
  inspectionCertificateExpiry: z.string().describe('The expiration date of the bus inspection certificate (YYYY-MM-DD).'),
  mileage: z.number().describe('The current mileage of the bus in kilometers.'),
  averageDailyMileage: z.number().describe('The average daily mileage of the bus in kilometers.'),
});
export type GenerateMaintenanceScheduleInput = z.infer<typeof GenerateMaintenanceScheduleInputSchema>;

const GenerateMaintenanceScheduleOutputSchema = z.object({
  maintenanceSchedule: z.array(
    z.object({
      task: z.string().describe('The maintenance task to be performed.'),
      dueDate: z.string().describe('The date by which the maintenance task should be completed (YYYY-MM-DD).'),
      priority: z.string().describe('The priority of the maintenance task (e.g., high, medium, low).'),
    })
  ).describe('A list of maintenance tasks and their due dates.')
});
export type GenerateMaintenanceScheduleOutput = z.infer<typeof GenerateMaintenanceScheduleOutputSchema>;

export async function generateMaintenanceSchedule(input: GenerateMaintenanceScheduleInput): Promise<GenerateMaintenanceScheduleOutput> {
  return generateMaintenanceScheduleFlow(input);
}

const PromptInputSchema = GenerateMaintenanceScheduleInputSchema.extend({
  currentDate: z.string(),
});

const generateMaintenanceSchedulePrompt = ai.definePrompt({
  name: 'generateMaintenanceSchedulePrompt',
  input: {schema: PromptInputSchema},
  output: {schema: GenerateMaintenanceScheduleOutputSchema},
  prompt: `You are an AI assistant specializing in generating maintenance schedules for school buses.

  Based on the following bus details, generate a maintenance schedule with specific tasks, due dates, and priorities. Consider factors such as mileage, engine type, age of the bus, and expiry dates.

  The current date is {{{currentDate}}}.

  Bus Number: {{{busNumber}}}
  Engine Type: {{{engineType}}}
  Year of Manufacturing: {{{yearOfManufacturing}}}
  Last Oil Change: {{{lastOilChange}}}
  Tire Condition: {{{tireCondition}}}
  Insurance Expiry: {{{insuranceExpiry}}}
  Inspection Certificate Expiry: {{{inspectionCertificateExpiry}}}
  Mileage (km): {{{mileage}}}
  Average Daily Mileage (km): {{{averageDailyMileage}}}

  Please provide the maintenance schedule in a structured format, including the task, due date (YYYY-MM-DD), and priority (high, medium, low).
  Tasks include oil changes (every 6 months), tire rotation (every 6 months), insurance renewal (before expiry), inspection renewal (before expiry) and other common bus maintenance tasks.
`,
});

const generateMaintenanceScheduleFlow = ai.defineFlow(
  {
    name: 'generateMaintenanceScheduleFlow',
    inputSchema: GenerateMaintenanceScheduleInputSchema,
    outputSchema: GenerateMaintenanceScheduleOutputSchema,
  },
  async input => {
    let retries = 3;
    let lastError: any;
    while (retries > 0) {
      try {
        const {output} = await generateMaintenanceSchedulePrompt({
          ...input,
          currentDate: format(new Date(), 'yyyy-MM-dd'),
        });
        return output!;
      } catch (e) {
        lastError = e;
        console.log(`Retrying... attempts left: ${retries - 1}`);
        retries--;
        await new Promise(resolve => setTimeout(resolve, 1000)); // wait 1s before retrying
      }
    }
    throw lastError;
  }
);
