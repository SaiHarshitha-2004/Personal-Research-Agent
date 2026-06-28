//backend/server.js

import dotenv from 'dotenv';
import { tavily } from '@tavily/core';
import { GoogleGenAI } from "@google/genai";
import express from 'express';
import cors from 'cors';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());


app.post("/api/summarize", async (req, res) => {
  console.log("Received request body API called:", req.body);

  console.log("Calling Tavily API for web search");
  const { query } = req.body;

  try {
    const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

    const webData = await client.search(query, {
      searchDepth: "advanced",   
    });

    const snippets = webData.results
      .map((r, i) => `Source ${i + 1}: ${r.content}`)
      .join("\n\n");

    console.log("Snippets extracted:", snippets.slice(0, 200), "...");


    console.log("Sending to Gemini for summarization");
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    var response = await ai.models.generateContent({
      model: "gemini-3.5-flash",   
      contents: `You are a research assistant. Summarize these search results 
      about "${query}". Return JSON only, no extra text:
      {
        "summary": "2-3 sentence summary",
        "key_points": ["point 1", "point 2", "point 3"],
        "relevance": 8
      }

      Search results: ${snippets}`,
    });
  }

  catch (error) {
    console.error("Error during summarization:", error);
    res.status(500).json({ error: "An error occurred during summarization." });
  
  }

  return res.json({ message: "Summarization completed successfully." , summary : response});
})   


app.listen(5000, () => {
  console.log('Server is running on port 5000');
});