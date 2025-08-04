import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-maintenance-logs.ts';
import '@/ai/flows/generate-maintenance-schedule.ts';
import '@/ai/flows/chat.ts';
