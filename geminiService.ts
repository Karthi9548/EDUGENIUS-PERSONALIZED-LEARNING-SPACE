import { GoogleGenAI, Type } from "@google/genai";
import { Question, QuizAttempt, MasteryLevel, StudyPlanDay, ChatMessage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const geminiService = {
  generateQuestions: async (source: string, mode: 'upload' | 'topic', difficulty: string): Promise<Question[]> => {
    // Truncate source to a safe character limit for prompt optimization
    const truncatedSource = source.slice(0, 15000);
    
    const prompt = mode === 'upload' 
      ? `Generate 5 multiple-choice questions based on the following text: "${truncatedSource}". Difficulty: ${difficulty}.`
      : `Generate 5 multiple-choice questions about the topic: "${source}". Difficulty: ${difficulty}.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              text: { type: Type.STRING },
              options: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING },
              skill: { type: Type.STRING },
              difficulty: { type: Type.STRING }
            },
            required: ["id", "text", "options", "correctAnswer", "explanation", "skill", "difficulty"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  },

  analyzeMistake: async (question: Question, userAnswer: string): Promise<{ analysis: string, mistakeType: string }> => {
    const prompt = `
      Question: ${question.text}
      Options: ${question.options.join(', ')}
      Correct Answer: ${question.correctAnswer}
      User Answer: ${userAnswer}
      
      Analyze why this answer is wrong and categorize the mistake (conceptual, calculation, or guess).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            mistakeType: { 
              type: Type.STRING,
              enum: ['conceptual', 'calculation', 'guess']
            }
          },
          required: ["analysis", "mistakeType"]
        }
      }
    });

    return JSON.parse(response.text || '{"analysis": "Unable to analyze", "mistakeType": "guess"}');
  },

  generateStudyPlan: async (history: QuizAttempt[], mastery: MasteryLevel[]): Promise<StudyPlanDay[]> => {
    const performanceData = JSON.stringify({ history, mastery });
    const prompt = `Based on this student's performance data: ${performanceData}, generate a 3-day personalized study plan.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              day: { type: Type.STRING },
              topics: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING } 
              },
              schedule: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    time: { type: Type.STRING },
                    activity: { type: Type.STRING }
                  },
                  required: ["time", "activity"]
                }
              }
            },
            required: ["day", "topics", "schedule"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  },

  chatbotChat: async (messages: ChatMessage[]): Promise<string> => {
    const chat = ai.chats.create({
      model: "gemini-2.5-flash-lite",
      config: {
        systemInstruction: "You are EduGenius AI, a helpful and encouraging tutor. You provide explanations, doubts clearing, and career guidance. Keep responses conversational and supportive."
      }
    });

    const lastMessage = messages[messages.length - 1];
    const response = await chat.sendMessage({
      message: lastMessage.content
    });

    return response.text || "I'm sorry, I couldn't process that.";
  },

  recommendNextTopic: async (mastery: MasteryLevel[]): Promise<string | null> => {
    const weakTopics = mastery.filter(m => m.level < 0.6).map(m => m.skill);
    if (weakTopics.length === 0) return null;
    
    // Pick the weakest
    const weakest = mastery.reduce((prev, curr) => prev.level < curr.level ? prev : curr);
    return weakest.skill;
  },

  getPrediction: async (historySummary: string): Promise<{ probability: number }> => {
    const prompt = `
      You are a knowledge tracing AI.

      Student performance summary:
      ${historySummary}

      Predict the probability (0 to 1) that the student will answer the next question correctly based on their recent skill accuracy and performance trends.

      Return ONLY a JSON object:
      { "probability": 0.65 }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            probability: { type: Type.NUMBER }
          },
          required: ["probability"]
        }
      }
    });

    return JSON.parse(response.text || '{"probability": 0.5}');
  }
};
