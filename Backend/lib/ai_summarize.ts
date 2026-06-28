import {GoogleGenAI} from "@google/genai";

export default async function summarizeText(query : String ) { 

    const ai = new GoogleGenAI({
        apiKey: process.env.GOOGLE_AI_Studio_API_KEY,
    });

    const response = await ai.models.generateContent({
        model : "gemini-3.5-flash",
        contents : `Please summarize the following text: ${query} , Extract only the json part of the response and return it as a JSON object. The JSON should have the following structure: { "summary": "..." }`,
    })

    console.log(response.text);
}