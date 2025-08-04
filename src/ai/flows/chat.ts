
'use server';

/**
 * @fileOverview A conversational AI flow for the BusCare chatbot.
 *
 * - chat - A function that handles the chatbot conversation.
 * - ChatInput - The input type for the chat function.
 * - ChatOutput - The return type for the chat function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { onSnapshot, collection, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { Bus } from '@/types';

const ChatInputSchema = z.object({
  message: z.string().describe('The user\'s message to the chatbot.'),
  schoolId: z.string().describe('The ID of the school to provide context for the chat.'),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })).optional().describe('The chat history.'),
});
export type ChatInput = z.infer<typeof ChatInputSchema>;

const ChatOutputSchema = z.object({
  response: z.string().describe('The chatbot\'s response to the user.'),
});
export type ChatOutput = z.infer<typeof ChatOutputSchema>;

async function getBusesForSchool(schoolId: string): Promise<Bus[]> {
    return new Promise((resolve, reject) => {
        const q = query(collection(db, 'buses'), where('schoolId', '==', schoolId));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const busesData: Bus[] = [];
            querySnapshot.forEach((doc) => {
                busesData.push({ id: doc.id, ...doc.data() } as Bus);
            });
            unsubscribe();
            resolve(busesData);
        }, (error) => {
            unsubscribe();
            reject(error);
        });
    });
}


export async function chat(input: ChatInput): Promise<ChatOutput> {
  return chatFlow(input);
}

const prompt = ai.definePrompt({
  name: 'chatPrompt',
  input: {schema: z.object({
    message: z.string(),
    busData: z.string(),
    history: z.any(),
  })},
  output: {schema: ChatOutputSchema},
  prompt: `You are a friendly and helpful AI assistant for BusCare, a school bus fleet management application. Your goal is to answer questions about the user's bus fleet or the application itself.

  Current Bus Fleet Data:
  {{{busData}}}

  Based on this data and the conversation history, answer the user's question.

  Question: {{{message}}}
  `,
  history: '{{history}}'
});

const chatFlow = ai.defineFlow(
  {
    name: 'chatFlow',
    inputSchema: ChatInputSchema,
    outputSchema: ChatOutputSchema,
  },
  async (input) => {
    const buses = await getBusesForSchool(input.schoolId);
    
    // Simplify the bus data to only include relevant info for the prompt
    const busDataContext = buses.map(bus => ({
        busNumber: bus.busNumber,
        driver: bus.driver,
        mileage: bus.mileage,
        upcomingMaintenance: bus.maintenanceSchedule.filter(t => !t.completed).length,
        overdueMaintenance: bus.maintenanceSchedule.filter(t => !t.completed && new Date(t.dueDate) < new Date()).length,
    }));

    const {output} = await prompt({
        message: input.message,
        busData: JSON.stringify(busDataContext, null, 2),
        history: input.history || [],
    });

    return output!;
  }
);
