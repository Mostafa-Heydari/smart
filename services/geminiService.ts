
import { GoogleGenAI, Type } from "@google/genai";
import type { Room } from '../types.js';
import { formatJalaaliDate } from '../utils/jalaaliDate.js';

export const getRoomSuggestion = async (query: string, rooms: Room[]): Promise<{ recommendation: string; reason: string; } | null> => {
  if (!process.env.API_KEY) {
    console.error("API_KEY environment variable not set. AI features will not work.");
    throw new Error("کلید API برای سرویس هوش مصنوعی تنظیم نشده است.");
  }
  
  // Initialize the client here, only when the function is called.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const today = new Date().toISOString().split('T')[0];

  const simplifiedRooms = rooms.map(room => ({
    id: room.id,
    name: room.name,
    capacity: room.capacity,
    equipment: room.equipment.map(e => e.name),
    booked_slots_today: room.bookings
        .filter(b => b.date === today)
        .map(b => b.timeSlot)
  }));

  const prompt = `
    You are an intelligent assistant for booking meeting rooms.
    Based on the user's request and the list of available rooms, recommend the best room.
    The user's request is in Persian. Your response must be in a structured JSON format.

    User Request: "${query}"

    Available Rooms:
    ${JSON.stringify(simplifiedRooms, null, 2)}

    Your task is to analyze the request and the rooms' properties (capacity, equipment, availability).
    Check the 'booked_slots_today' array for each room. An empty array means the room is fully available today. 
    If the user requests a specific time, make sure it's not in the booked slots.
    Return the ID of the most suitable room and a brief reason for your recommendation in Persian.
    If no suitable room is found, return null for the recommendation.
    `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendation: {
              type: Type.STRING,
              description: 'The ID of the recommended room. e.g., "room-1". Should be null if no room is suitable.',
            },
            reason: {
              type: Type.STRING,
              description: 'A brief explanation for the recommendation in Persian.',
            },
          },
          required: ["recommendation", "reason"]
        },
      },
    });

    const jsonString = response.text;
    const result = JSON.parse(jsonString);
    
    if (result.recommendation === null) {
        return { recommendation: '', reason: result.reason };
    }

    return result;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("خطا در برقراری ارتباط با سرویس هوش مصنوعی.");
  }
};