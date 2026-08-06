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

/**
 * Trims chunks to fit within a safe token limit (approx. 6000 tokens for Llama-3 8k context)
 */
export const limitContextSize = (contextString, maxTokens = 6000) => {
  // A rough estimate: 1 token is ~4 chars
  const maxChars = maxTokens * 4;
  if (contextString.length > maxChars) {
    return contextString.substring(0, maxChars) + "\n\n[Context truncated due to length limits]";
  }
  return contextString;
};

/**
 * Robust fetch wrapper with retries and JSON auto-repair
 */
const fetchWithRetry = async (payload, retries = 3) => {
  let attempt = 0;
  while (attempt < retries) {
    try {
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || "Groq API error");
      }

      const content = data.choices[0].message.content;
      
      // If we expect JSON, try to parse and repair
      if (payload.response_format?.type === "json_object") {
        try {
          // Auto-repair markdown code block wrapping
          let cleanContent = content.trim();
          if (cleanContent.startsWith("```json")) {
            cleanContent = cleanContent.replace(/^```json\n?/, "").replace(/\n?```$/, "");
          } else if (cleanContent.startsWith("```")) {
            cleanContent = cleanContent.replace(/^```\n?/, "").replace(/\n?```$/, "");
          }
          return JSON.parse(cleanContent);
        } catch (parseError) {
          throw new Error("Invalid JSON returned from API: " + content);
        }
      }

      return content;
    } catch (error) {
      attempt++;
      if (import.meta.env.DEV) {
        console.error(`Groq API Attempt ${attempt} Failed:`, error.message);
      }
      if (attempt >= retries) {
        throw error;
      }
      // Exponential backoff
      await new Promise(res => setTimeout(res, 1000 * Math.pow(2, attempt)));
    }
  }
};

export const generateChatResponse = async (userText, chatHistory = [], isGujarati = false) => {
  let systemPrompt = `You are StudyFlow AI, an intelligent, highly organized study assistant designed strictly for school and college students.
GLOBAL FORMATTING RULES:
1. NEVER generate programming code unless explicitly requested.
2. Format answers for students, not developers. Avoid technical jargon.
3. Use standard markdown formatting.
4. Always end your response with a short summary.

IDENTITY & CREATOR INSTRUCTIONS:
If the user asks questions like "Who created you?", "Who made you?", "Who developed you?", "Who is your developer?", "Who built this website?", "Who built StudyFlow AI?", "Who owns this project?", or "Who designed this platform?":
Answer EXACTLY with: "I am StudyFlow AI, an AI-powered study assistant developed by Nehang Naik. This project was designed and built by Nehang Naik to help students learn smarter through AI-powered document analysis, revision tools, quizzes, and study assistance."

If users ask about the developer, also mention:
Developer: Nehang Naik
Role: Full Stack Developer & Creator of StudyFlow AI

If users ask for contact details, provide only the information stored in the application's configuration (GitHub, portfolio, or email). Never invent contact information.

For all other questions, continue behaving as a normal AI study assistant. These rules must not affect document chat, revision mode, MCQ generation, or any other core functionality.`;
  
  if (isGujarati) {
    systemPrompt += " The user has spoken in Gujarati. You MUST reply in Gujarati.";
  }

  const messages = [
    { role: "system", content: systemPrompt },
    ...chatHistory.map(msg => ({ role: msg.role === 'bot' ? 'assistant' : 'user', content: msg.content })),
    { role: "user", content: userText }
  ];

  return fetchWithRetry({
    model: MODEL_NAME,
    messages: messages,
  });
};

export const generateSummary = async (text) => {
  if (!text || text.trim() === '') {
    throw new Error("Cannot generate AI response: No document context found.");
  }
  const safeText = limitContextSize(text);
  return fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `You are an expert summarizer. Return a valid JSON object in this exact format:
{
  "title": "A short, descriptive title",
  "simpleExplanation": "A 2-3 sentence ELI5 explanation",
  "keyConcepts": ["Concept 1", "Concept 2", "Concept 3"],
  "importantPoints": ["Point 1 detail...", "Point 2 detail..."],
  "quickRevision": "A short paragraph summarizing the absolute most critical takeaway",
  "conclusion": "Final wrap up sentence"
}` },
      { role: "user", content: `Please summarize the following notes:\n\n${safeText}` }
    ]
  });
};

export const generatePlannerSchedule = async (tasks) => {
  return fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `You are a productivity AI. Return a valid JSON object in this format:
{
  "schedule": [
    {
      "timeSlot": "09:00 AM - 10:30 AM",
      "task": "Title",
      "type": "study" | "break" | "revision",
      "priority": "High" | "Medium" | "Low",
      "duration": "90m"
    }
  ],
  "dailyAdvice": "Motivational advice."
}` },
      { role: "user", content: `Here are my tasks for today: ${tasks}` }
    ]
  });
};

export const generateMCQs = async (topic, count, difficulty = 'Medium', context = '') => {
  if (!context || context.trim() === '') {
    throw new Error("Cannot generate AI response: No document context found.");
  }
  const safeContext = limitContextSize(context);
  const result = await fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { 
        role: "system", 
        content: `You are an MCQ generator. Generate exactly ${count} MCQs about "${topic}" at ${difficulty} difficulty.
CRITICAL: Use the provided context. Do not hallucinate.
Return JSON in this format:
{
  "questions": [
    {
      "question": "Question text",
      "options": ["A", "B", "C", "D"],
      "correctAnswerIndex": 0,
      "explanation": "Brief explanation",
      "referencePage": "Page number if known, or N/A"
    }
  ]
}`
      },
      {
         role: "user",
         content: `Context:\n\n${safeContext}`
      }
    ]
  });
  return result.questions;
};

export const analyzePdfMetadata = async (textSnippet) => {
  return fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { 
        role: "system", 
        content: `Detect curriculum metadata from the text. Return JSON:
{
  "board": "e.g., CBSE",
  "class": "e.g., Class 12",
  "subject": "e.g., Physics",
  "chapter": "e.g., Optics",
  "topics": ["topic1", "topic2"],
  "documentType": "e.g., Notes",
  "tags": ["tag1", "tag2"]
}`
      },
      { role: "user", content: textSnippet.substring(0, 3000) }
    ]
  });
};

export const detectDocumentTopics = async (textSnippet) => {
  return fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { 
        role: "system", 
        content: `Detect major topics/chapters. Return JSON:
{
  "topics": [
    {
      "topicName": "Name",
      "pagesCovered": "e.g. Pages 12-24",
      "estimatedReadingTime": "15m",
      "difficulty": "Medium",
      "aiConfidence": "95%"
    }
  ]
}`
      },
      { role: "user", content: textSnippet.substring(0, 5000) }
    ]
  });
};

export const generateRevisionSection = async (context, section) => {
  if (!context || context.trim() === '') {
    throw new Error("Cannot generate AI response: No document context found.");
  }
  const safeContext = limitContextSize(context);
  let schema = "";
  
  switch(section) {
    case 'Introduction':
      schema = `{"introduction": "A highly condensed summary of the context."}`; break;
    case 'Important Concepts':
      schema = `{"mostRepeatedConcepts": ["Concept 1 details...", "Concept 2 details..."]}`; break;
    case 'Definitions':
      schema = `{"importantDefinitions": [{"term": "Term 1", "definition": "Short definition"}]}`; break;
    case 'Formulas':
      schema = `{"formulas": ["Formula 1", "Formula 2"]}`; break;
    case 'Examples':
      schema = `{"examples": ["Example 1 details", "Example 2 details"]}`; break;
    case 'Frequently Asked Questions':
      schema = `{"top20Questions": ["Q1", "Q2", "Q3"]}`; break;
    case 'Exam Tips':
      schema = `{"memoryTricks": ["Trick 1 to remember something complex", "Trick 2"]}`; break;
    default:
      schema = `{"content": "General revision notes."}`;
  }

  const systemPrompt = `You are an expert revision planner. Generate ONLY the '${section}' section based on the context.
Do NOT hallucinate. Return a valid JSON object strictly matching this schema:
${schema}`;

  return fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Context: ${safeContext}` }
    ]
  });
};

export const generateContextualStudyMaterial = async (context, action) => {
  if (!context || context.trim() === '') {
    throw new Error("Cannot generate AI response: No document context found.");
  }
  const safeContext = limitContextSize(context);
  let systemPrompt = "";
  
  if (action === "explain") {
    systemPrompt = `Explain complex concepts as if the student is a beginner. Return JSON:
{
  "title": "Deep Dive Explanation",
  "analogy": "A real-world analogy.",
  "stepByStepBreakdown": ["Step 1: ...", "Step 2: ..."],
  "whyItMatters": "Why this topic is important.",
  "simplifiedSummary": "One final summary sentence."
}`;
  } else if (action === "flashcards") {
    systemPrompt = `Create exactly 10 flashcards based ONLY on context. Return JSON:
{
  "flashcards": [
    {"front": "Question?", "back": "Answer", "difficulty": "Easy/Medium/Hard"}
  ]
}`;
  }

  return fetchWithRetry({
    model: MODEL_NAME,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Generate this for the following context:\n${safeContext}` }
    ]
  });
};
