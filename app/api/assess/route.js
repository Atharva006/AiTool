import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(req) {
  const { type, payload } = await req.json();
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  try {
    // SCENARIO 1: Generate Questions
    if (type === "GENERATE_QUESTIONS") {
      const prompt = `
        I am a developer skilled in: ${payload.skills}.
        Generate 3 distinct, conceptual technical interview questions to test my depth.
        Return ONLY a raw JSON array of strings. Example: ["Question 1", "Question 2"].
        Do not include markdown formatting.
      `;
      
      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      // Clean up markdown if Gemini adds it
      const cleanedText = responseText.replace(/```json|```/g, "").trim();
      
      return NextResponse.json({ questions: JSON.parse(cleanedText) });
    } 
    
    // SCENARIO 2: Analyze Answers
    if (type === "ANALYZE_ANSWERS") {
      const prompt = `
        Context: Developer assessment.
        Skills: ${payload.skills}
        
        Q&A History:
        ${payload.qa.map((item, i) => `Q${i+1}: ${item.question}\nUser Answer: ${item.answer}`).join("\n\n")}
        
        Task:
        1. Rate the answers (Briefly).
        2. Identify specific knowledge gaps.
        3. Provide a strict checklist of what to learn next to fill those gaps.
        
        Keep the tone professional and constructive.
      `;

      const result = await model.generateContent(prompt);
      return NextResponse.json({ analysis: result.response.text() });
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "AI Error" }, { status: 500 });
  }
}