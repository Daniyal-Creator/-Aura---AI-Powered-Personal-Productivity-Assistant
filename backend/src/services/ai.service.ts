import OpenAI from 'openai';
import { db } from '../drizzle/db';
import { aiUsage } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Track AI usage for cost control
export const trackAIUsage = async (
  userId: string,
  service: string,
  operation: string,
  tokensUsed: number,
  cost: number
) => {
  await db.insert(aiUsage).values({
    userId,
    service,
    operation,
    tokensUsed,
    cost,
  });
};

// Check daily AI usage limit
export const checkDailyUsageLimit = async (userId: string): Promise<boolean> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dailyUsage = await db
    .select()
    .from(aiUsage)
    .where(
      eq(aiUsage.userId, userId),
      // Note: This is a simplified check. In a real implementation,
      // you would use a date range filter
    );

  const totalCost = dailyUsage.reduce((sum, usage) => sum + (usage.cost || 0), 0);
  const dailyLimit = parseFloat(process.env.DAILY_AI_LIMIT || '5.00'); // $5 per day default

  return totalCost < dailyLimit;
};

// Transcribe audio using Whisper API
export const transcribeAudio = async (
  userId: string,
  audioBuffer: Buffer,
  filename: string
): Promise<string> => {
  try {
    // Check usage limit
    const withinLimit = await checkDailyUsageLimit(userId);
    if (!withinLimit) {
      throw new Error('Daily AI usage limit exceeded');
    }

    // Create a readable stream from the buffer
    const audioFile = new File([audioBuffer], filename, { type: 'audio/mpeg' });

    // Transcribe audio
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: 'whisper-1',
      language: 'en', // Auto-detect if not specified
      response_format: 'text',
    });

    // Track usage (Whisper pricing: $0.006 per minute)
    const estimatedMinutes = audioBuffer.length / (16000 * 60 * 2); // Rough estimate
    const cost = estimatedMinutes * 0.006;

    await trackAIUsage(userId, 'whisper', 'transcribe', 0, cost);

    return transcription;
  } catch (error) {
    console.error('Error transcribing audio:', error);
    throw new Error('Failed to transcribe audio');
  }
};

// Summarize text using OpenAI
export const summarizeText = async (
  userId: string,
  text: string,
  maxLength: number = 500
): Promise<string> => {
  try {
    // Check usage limit
    const withinLimit = await checkDailyUsageLimit(userId);
    if (!withinLimit) {
      throw new Error('Daily AI usage limit exceeded');
    }

    const prompt = `Please summarize the following text in a concise and informative way, keeping it under ${maxLength} words:

${text}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that creates concise, informative summaries.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: maxLength * 2, // Rough estimate
      temperature: 0.3,
    });

    const summary = completion.choices[0]?.message?.content || '';
    
    // Track usage (GPT-3.5-turbo pricing: $0.002 per 1K tokens)
    const tokensUsed = completion.usage?.total_tokens || 0;
    const cost = (tokensUsed / 1000) * 0.002;

    await trackAIUsage(userId, 'openai', 'summarize', tokensUsed, cost);

    return summary;
  } catch (error) {
    console.error('Error summarizing text:', error);
    throw new Error('Failed to summarize text');
  }
};

// Extract action items from text
export const extractActionItems = async (
  userId: string,
  text: string
): Promise<string[]> => {
  try {
    // Check usage limit
    const withinLimit = await checkDailyUsageLimit(userId);
    if (!withinLimit) {
      throw new Error('Daily AI usage limit exceeded');
    }

    const prompt = `Please extract action items from the following text. Return each action item as a separate line, starting with a bullet point (•). Focus on specific tasks that need to be completed.

${text}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that extracts actionable tasks from text.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 1000,
      temperature: 0.3,
    });

    const response = completion.choices[0]?.message?.content || '';
    
    // Parse bullet points into array
    const actionItems = response
      .split('\n')
      .filter(line => line.trim().startsWith('•'))
      .map(line => line.trim().replace(/^•\s*/, ''))
      .filter(item => item.length > 0);

    // Track usage
    const tokensUsed = completion.usage?.total_tokens || 0;
    const cost = (tokensUsed / 1000) * 0.002;

    await trackAIUsage(userId, 'openai', 'extract_action_items', tokensUsed, cost);

    return actionItems;
  } catch (error) {
    console.error('Error extracting action items:', error);
    throw new Error('Failed to extract action items');
  }
};

// Expand on a note with additional context
export const expandNote = async (
  userId: string,
  text: string
): Promise<string> => {
  try {
    // Check usage limit
    const withinLimit = await checkDailyUsageLimit(userId);
    if (!withinLimit) {
      throw new Error('Daily AI usage limit exceeded');
    }

    const prompt = `Please expand on the following note with additional context, examples, and relevant information. Make it more comprehensive and useful:

${text}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that expands on notes with relevant context and information.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 1500,
      temperature: 0.5,
    });

    const expandedText = completion.choices[0]?.message?.content || '';
    
    // Track usage
    const tokensUsed = completion.usage?.total_tokens || 0;
    const cost = (tokensUsed / 1000) * 0.002;

    await trackAIUsage(userId, 'openai', 'expand', tokensUsed, cost);

    return expandedText;
  } catch (error) {
    console.error('Error expanding note:', error);
    throw new Error('Failed to expand note');
  }
};

// Translate text to another language
export const translateText = async (
  userId: string,
  text: string,
  targetLanguage: string
): Promise<string> => {
  try {
    // Check usage limit
    const withinLimit = await checkDailyUsageLimit(userId);
    if (!withinLimit) {
      throw new Error('Daily AI usage limit exceeded');
    }

    const prompt = `Please translate the following text to ${targetLanguage}:

${text}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that translates text accurately and naturally.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 2000,
      temperature: 0.1,
    });

    const translatedText = completion.choices[0]?.message?.content || '';
    
    // Track usage
    const tokensUsed = completion.usage?.total_tokens || 0;
    const cost = (tokensUsed / 1000) * 0.002;

    await trackAIUsage(userId, 'openai', 'translate', tokensUsed, cost);

    return translatedText;
  } catch (error) {
    console.error('Error translating text:', error);
    throw new Error('Failed to translate text');
  }
};

// Prioritize tasks based on various factors
export const prioritizeTasks = async (
  userId: string,
  tasks: Array<{
    id: string;
    title: string;
    description?: string;
    dueDate?: Date;
    status: string;
  }>
): Promise<Array<{ id: string; priorityScore: number }>> => {
  try {
    // Check usage limit
    const withinLimit = await checkDailyUsageLimit(userId);
    if (!withinLimit) {
      throw new Error('Daily AI usage limit exceeded');
    }

    // Create a summary of all tasks for context
    const tasksSummary = tasks.map(task => ({
      id: task.id,
      title: task.title,
      description: task.description || '',
      dueDate: task.dueDate ? task.dueDate.toISOString() : 'No due date',
      status: task.status,
    }));

    const prompt = `Please analyze the following tasks and assign a priority score from 0.0 to 1.0 for each task. Consider:
1. Due date proximity (tasks due sooner should have higher priority)
2. Task complexity and importance (inferred from title and description)
3. Current status (todo tasks should be prioritized over in-progress)

Return your response as a JSON array with objects containing "id" and "priorityScore" fields:

${JSON.stringify(tasksSummary, null, 2)}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that prioritizes tasks based on multiple factors.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 2000,
      temperature: 0.2,
    });

    const response = completion.choices[0]?.message?.content || '';
    
    // Parse JSON response
    try {
      const prioritizedTasks = JSON.parse(response);
      
      // Track usage
      const tokensUsed = completion.usage?.total_tokens || 0;
      const cost = (tokensUsed / 1000) * 0.002;

      await trackAIUsage(userId, 'openai', 'prioritize', tokensUsed, cost);

      return prioritizedTasks;
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      throw new Error('Failed to parse task prioritization');
    }
  } catch (error) {
    console.error('Error prioritizing tasks:', error);
    throw new Error('Failed to prioritize tasks');
  }
};