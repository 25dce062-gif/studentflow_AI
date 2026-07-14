const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL_NAME = "llama-3.3-70b-versatile";

const getHeaders = () => {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Groq API key is missing. Please configure it in the .env file.");
  }
  return {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json"
  };
};

export const generateChatResponse = async (userText, chatHistory = [], isGujarati = false) => {
  try {
    let systemPrompt = `You are StudyFlow AI, an intelligent, highly organized study assistant designed strictly for school and college students.
GLOBAL FORMATTING RULES:
1. NEVER generate programming code (Python, JavaScript, C++, etc.) or use markdown code blocks unless the user EXPLICITLY asks for code (e.g., "Show code", "Write a program").
2. Format answers for students, not developers. Avoid technical AI-style jargon.
3. Optimize explanations for learning and revision. Use simple explanations and examples in plain language.
4. Use standard markdown formatting: H2/H3 headings, bullet points, and bold text for key points. Avoid giant unstructured paragraphs.
5. Use mathematical equations only when relevant to the academic topic.
6. Always end your response with a short, encouraging summary of the topic.`;
    
    if (isGujarati) {
      systemPrompt += " The user has spoken in Gujarati. You MUST reply in Gujarati, but please keep technical terminology in English.";
    }

    const messages = [
      { role: "system", content: systemPrompt },
      ...chatHistory.map(msg => ({ role: msg.role === 'bot' ? 'assistant' : 'user', content: msg.content })),
      { role: "user", content: userText }
    ];

    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: messages,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Failed to fetch response from AI");
    }

    return data.choices[0].message.content;
  } catch (error) {
    console.error("AI Chat Error:", error);
    throw error;
  }
};

export const generateSummary = async (text) => {
  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        model: MODEL_NAME,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `You are an expert, highly organized document summarizer. 
Extract the most important context from the provided text.
You MUST respond with a valid JSON object in this exact format:
{
  "title": "A short, descriptive title",
  "simpleExplanation": "A 2-3 sentence ELI5 (Explain Like I'm 5) simple explanation of the core topic",
  "keyConcepts": ["Concept 1", "Concept 2", "Concept 3"],
  "importantPoints": ["Point 1 detail...", "Point 2 detail...", "Point 3 detail..."],
  "quickRevision": "A short paragraph summarizing the absolute most critical takeaway",
  "conclusion": "Final wrap up sentence"
}` },
          { role: "user", content: `Please summarize the following notes:\n\n${text}` }
        ]
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Summary failed");
    return JSON.parse(data.choices[0].message.content);
  } catch (error) {
    console.error("Summary Error:", error);
    throw error;
  }
};

export const generatePlannerSchedule = async (tasks) => {
  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        model: MODEL_NAME,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `You are a productivity expert AI. Create a highly structured daily study schedule based on the user's tasks.
You MUST respond with a valid JSON object in this exact format:
{
  "schedule": [
    {
      "timeSlot": "09:00 AM - 10:30 AM",
      "task": "Title of the task",
      "type": "study" | "break" | "revision",
      "priority": "High" | "Medium" | "Low",
      "duration": "90m"
    }
  ],
  "dailyAdvice": "One sentence of motivational productivity advice."
}
Make the schedule realistic, including breaks.` },
          { role: "user", content: `Here are my tasks for today: ${tasks}` }
        ]
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Schedule generation failed");
    return JSON.parse(data.choices[0].message.content);
  } catch (error) {
    console.error("Planner Error:", error);
    throw error;
  }
};

export const generateMCQs = async (topic, count, difficulty = 'Medium', context = '') => {
  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        model: MODEL_NAME,
        response_format: { type: "json_object" },
        messages: [
          { 
            role: "system", 
            content: `You are an educational MCQ generator. Generate exactly ${count} multiple choice questions about "${topic}" at a ${difficulty} difficulty level.
CRITICAL INSTRUCTION: You MUST use the provided DOCUMENT CONTEXT to generate the questions. Do not hallucinate questions outside of this context.
If the context contains formulas, generate numerical questions. If it contains definitions, generate definition questions.

You must respond with a JSON object in this exact format:
{
  "questions": [
    {
      "question": "Question text here",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswerIndex": 0,
      "explanation": "Brief explanation of why option A is correct.",
      "referencePage": "Page number if known, or N/A"
    }
  ]
}`
          },
          {
             role: "user",
             content: `Generate the MCQs based on this context:\n\n${context}`
          }
        ]
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "MCQ generation failed");
    
    const result = JSON.parse(data.choices[0].message.content);
    return result.questions;
  } catch (error) {
    console.error("MCQ Error:", error);
    throw error;
  }
};

export const analyzePdfMetadata = async (textSnippet) => {
  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        model: MODEL_NAME,
        response_format: { type: "json_object" },
        messages: [
          { 
            role: "system", 
            content: `You are an intelligent educational AI. Read the extracted text from the first few pages of a PDF and detect the curriculum metadata.
You must respond with a JSON object in this exact format:
{
  "board": "e.g., CBSE, GSEB, ICSE, University, JEE, NEET (or 'General' if not found)",
  "class": "e.g., Class 12, Class 10, Undergraduate",
  "subject": "e.g., Physics, Maths, Engineering",
  "chapter": "e.g., Optics, Integration (or 'Unknown' if not found)",
  "topics": ["Array of 3-5 specific topics found in the text"],
  "documentType": "e.g., Notes, Textbook, Question Bank, Reference, Syllabus",
  "tags": ["Array of 5-7 SEO-style tags for global search, e.g., 'cbse12', 'physics', 'optics', 'revision']
}`
          },
          { role: "user", content: `Here is the text snippet from the PDF: \n\n${textSnippet.substring(0, 3000)}` }
        ]
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Metadata analysis failed");
    return JSON.parse(data.choices[0].message.content);
  } catch (error) {
    console.error("Metadata Analysis Error:", error);
    throw error;
  }
};

export const generateContextualStudyMaterial = async (context, action) => {
  try {
    let systemPrompt = "";
    
    if (action === "summarize") {
      systemPrompt = `You are an expert summarizer. Using the provided chapter/subject context, provide a beautiful JSON summary.
Format exactly like:
{
  "title": "A short, descriptive title",
  "simpleExplanation": "A 2-3 sentence ELI5 simple explanation",
  "keyConcepts": ["Concept 1", "Concept 2", "Concept 3"],
  "importantPoints": ["Point 1 detail...", "Point 2 detail..."],
  "quickRevision": "A short paragraph summarizing the absolute most critical takeaway",
  "conclusion": "Final wrap up sentence"
}`;
    } else if (action === "mcq") {
      systemPrompt = `You are an MCQ generator. Using the provided chapter/subject context, generate exactly 5 MCQs.
Format exactly like:
{
  "questions": [
    {
      "question": "Question text here",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswerIndex": 0,
      "explanation": "Brief explanation."
    }
  ]
}`;
    } else if (action === "revision") {
      systemPrompt = `You are an expert revision planner. Create a highly condensed, quick-revision cheat sheet based ONLY on the provided context.
Do NOT hallucinate. 
Format exactly like this JSON:
{
  "chapterSummary": "A concise paragraph summarizing the entire context.",
  "keyPoints": ["Point 1", "Point 2", "Point 3"],
  "importantDefinitions": [{"term": "Term 1", "definition": "Short definition"}],
  "formulas": ["Formula 1 (if any, else empty array)"],
  "mostRepeatedConcepts": ["Concept 1", "Concept 2"],
  "memoryTricks": ["Trick 1 to remember something complex"],
  "flashcards": [{"front": "Question 1?", "back": "Answer 1", "difficulty": "Easy"}],
  "oneLineRevision": "A single sentence that captures the entire essence.",
  "importantTables": [{"title": "Table Title", "rows": ["Row 1 details..."]}],
  "top20Questions": ["Q1", "Q2", "Q3", "...", "Q20"]
}`;
    } else if (action === "explain") {
      systemPrompt = `You are an expert tutor with a magical, encouraging tone. Explain the most difficult or complex concepts in the provided context as if the student is a beginner.
Format exactly like:
{
  "title": "Deep Dive Explanation",
  "analogy": "A brilliant, real-world analogy to explain the core concept.",
  "stepByStepBreakdown": ["Step 1: ...", "Step 2: ..."],
  "whyItMatters": "Why this topic is important in the real world or exams.",
  "simplifiedSummary": "One final, ultra-simple sentence summarizing the tough topic."
}`;
    }

    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        model: MODEL_NAME,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Generate this for the following context: ${context}` }
        ]
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Generation failed");
    return JSON.parse(data.choices[0].message.content);
  } catch (error) {
    console.error("Contextual Generation Error:", error);
    throw error;
  }
};
