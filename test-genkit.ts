import { config } from 'dotenv';
config();

import { searchExperiment } from './src/ai/flows/search-experiment-flow';
import { chatWithAssistant } from './src/ai/flows/experiment-chat-flow';

async function runTests() {
  console.log("Testing Valid Online Search...");
  try {
    const validResult = await searchExperiment({ query: 'Make a volcano' });
    console.log('Volcano Result:', validResult.isNotFound ? 'NOT FOUND' : 'FOUND');
  } catch (e) {
    console.error('Search error:', e);
  }

  console.log("\\nTesting Invalid Online Search...");
  try {
    const invalidResult = await searchExperiment({ query: 'How to bake a chocolate cake' });
    console.log('Cake Result:', invalidResult.isNotFound ? 'NOT FOUND (Correct)' : 'FOUND (Incorrect)');
  } catch (e) {
    console.error('Search error:', e);
  }

  console.log("\\nTesting Invalid Chat Assistant...");
  try {
    const chatResult = await chatWithAssistant({
      query: 'What is the capital of France?',
      experimentContext: null
    });
    console.log('Chat Output:', chatResult.answer);
  } catch (e) {
    console.error('Chat error:', e);
  }
}

runTests();
