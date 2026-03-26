import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface QuestionContext {
  interests: string[];
  level: number;
  previousAnswers?: string[];
}

@Injectable()
export class AiService {
  constructor(private configService: ConfigService) {}

  /**
   * Generate AI questions based on user interests and level
   * This is a simplified version. In production, integrate with OpenAI/Claude/Gemini API
   */
  async generateQuestions(context: QuestionContext): Promise<string[]> {
    try {
      const { interests, level } = context;
      const provider = this.configService.get('AI_PROVIDER') || 'gemini';

      if (provider === 'gemini') {
        return this.generateGeminiQuestions(interests, level);
      }

      // Strict AI Mode: No static fallbacks allowed.
      console.warn(
        'AI Provider not configured or invalid. strict mode enabled.',
      );
      return [];
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  /**
   * Template questions have been removed as per user request.
   * System now relies strictly on AI generation.
   */
  private getTemplateQuestions(interests: string[], level: number): string[] {
    try {
      return [
        'Error: AI Generation Failed. Please check server logs and API Key.',
        'System is in Strict AI Mode.',
        'No static questions available.',
        'Please provide a valid Gemini API Key.',
        'Contact Admin.',
      ];
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  private shuffleArray<T>(array: T[]): T[] {
    try {
      const shuffled = [...array];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  /**
   * Placeholder for actual AI API integration
   * Uncomment and implement when ready to integrate with OpenAI/Claude/Gemini
   */
  private async generateGeminiQuestions(
    interests: string[],
    level: number,
  ): Promise<string[]> {
    try {
      // Dynamic import to avoid issues if package is not installed
      const { GoogleGenerativeAI } = await import('@google/generative-ai');

      const apiKey = this.configService.get('AI_API_KEY');
      if (!apiKey || apiKey === 'free') {
        console.warn(
          'Gemini API key missing or invalid, falling back to mock questions',
        );
        return this.getTemplateQuestions(interests, level).slice(0, 5);
      }

      const genAI = new GoogleGenerativeAI(apiKey);
      const modelName =
        this.configService.get('AI_MODEL') || 'gemini-2.5-flash';
      const model = genAI.getGenerativeModel({ model: modelName });

      const prompt = `Generate 5 engaging, personality-revealing Multiple Choice Questions (MCQs) for a user interested in ${interests.join(', ')}. 
      The questions should be suitable for a game level ${level} (1=easy/fun, 10=deep/philosophical).
      
      For each question, provide:
      1. The question text.
      2. 4 distinct options.
      3. The index of the correct answer (0-3) as an INTEGER.

      Return ONLY a JSON array of objects, e.g.:
      [
        {
          "question": "If you were a jungle animal, which path would you take?",
          "options": ["The sunlit clearing", "The dark cave", "The river bank", "The high canopy"],
          "correctAnswerIndex": 0
        }
      ]
      No other text.`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Clean up markdown code blocks if present
      const cleanText = text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(cleanText);
    } catch (error) {
      console.error('Failed to generate Gemini questions:', error);
      return [];
    }
  }

  /**
   * Validates if the user's answer is meaningful/valid using AI.
   * Returns true if valid, false if gibberish or completely irrelevant.
   */
  async validateAnswer(question: string, answer: string): Promise<boolean> {
    try {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const apiKey = this.configService.get('AI_API_KEY');

      if (!apiKey || apiKey === 'free') {
        // Fallback for no API key: check basic length
        return answer.length > 5;
      }

      const genAI = new GoogleGenerativeAI(apiKey);
      const modelName =
        this.configService.get('AI_MODEL') || 'gemini-2.5-flash';
      const model = genAI.getGenerativeModel({ model: modelName });

      // We ask Gemini to classify the answer
      const prompt = `
      Question: "${question}"
      User Answer: "${answer}"
      
      Task: Determine if the answer is a valid, meaningful response to the question.
      - Reject random gibberish (e.g., "adsf", "blah blah").
      - Reject extremely short/meaningless answers (e.g. "idk", "no").
      - Allow creative or simple answers if they make sense.
      
      Respond with ONLY the word "VALID" or "INVALID". No other text.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text().trim().toUpperCase();

      console.log(`AI Validation: Answer="${answer}" => ${text}`);

      return text.includes('VALID');
    } catch (error) {
      console.error('AI Verification failed:', error);
      // Fallback: be lenient on error, but ensure minimal length
      return answer.length > 3;
    }
  }
}
