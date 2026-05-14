const Groq = require("groq-sdk");

/**
 * AI-powered prescription service using Groq API
 * Provides intelligent medicine suggestions based on diagnosis
 */

/**
 * Generate medicine suggestions based on a diagnosis
 * Uses Groq AI to suggest appropriate medications with dosage information
 *
 * @param {string} diagnosis - The medical diagnosis to base suggestions on
 * @returns {Promise<Array>} Array of suggested medicines with dosage, frequency, and duration
 */
const generatePrescription = async (diagnosis) => {
  try {
    if (!diagnosis || diagnosis.trim().length === 0) {
      throw new Error("Diagnosis is required to generate prescription suggestions");
    }

    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    const systemPrompt = `You are a medical AI assistant specializing in pharmacology. Your task is to suggest appropriate medications based on a given diagnosis. 

IMPORTANT RULES:
- Only suggest common, well-established medications
- Always include dosage, frequency, and typical duration
- Format your response as a valid JSON array ONLY
- Each medicine object must have: name, dosage, frequency, duration
- Be conservative and safe in recommendations
- Include a disclaimer that these are suggestions and a real doctor should review

Response format (JSON array only, no markdown):
[
  {
    "name": "Medicine Name",
    "dosage": "e.g., 500mg",
    "frequency": "e.g., Twice daily",
    "duration": "e.g., 7 days"
  }
]`;

    const userPrompt = `Suggest medicines for the following diagnosis: "${diagnosis}". Return only a JSON array of medicine objects with name, dosage, frequency, and duration fields.`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      model: "llama3-8b-8192", // Fast, capable model for this use case
      temperature: 0.3, // Lower temperature for more consistent, medical-safe output
      max_tokens: 1024,
      top_p: 0.9,
    });

    const aiResponse = completion.choices[0]?.message?.content;

    if (!aiResponse) {
      throw new Error("Empty response from AI service");
    }

    // Parse JSON from AI response (handle potential markdown code blocks)
    let medicines;
    try {
      // Try to extract JSON if wrapped in markdown code blocks
      const jsonMatch = aiResponse.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      const jsonString = jsonMatch ? jsonMatch[1] : aiResponse;
      medicines = JSON.parse(jsonString.trim());
    } catch (parseError) {
      console.error("AI Response Parse Error:", parseError.message);
      console.error("Raw AI Response:", aiResponse);
      // Return a fallback with the raw response for manual review
      return {
        medicines: [],
        rawResponse: aiResponse,
        error: "Could not parse AI response. Please review manually.",
      };
    }

    // Validate the parsed data
    if (!Array.isArray(medicines)) {
      return {
        medicines: [],
        rawResponse: aiResponse,
        error: "AI response was not a valid medicine array.",
      };
    }

    // Ensure each medicine has required fields
    const validatedMedicines = medicines
      .filter((med) => med && typeof med === "object")
      .map((med) => ({
        name: med.name || "Unnamed Medicine",
        dosage: med.dosage || "As directed by physician",
        frequency: med.frequency || "As directed",
        duration: med.duration || "As prescribed",
      }));

    return {
      medicines: validatedMedicines,
      diagnosis,
      disclaimer:
        "These medicine suggestions are AI-generated and should be reviewed by a licensed physician before prescribing. This is not medical advice.",
    };
  } catch (error) {
    console.error("Groq AI Prescription Error:", error.message);

    // Return structured error instead of throwing
    return {
      medicines: [],
      error: error.message || "Failed to generate prescription suggestions",
      diagnosis,
    };
  }
};

/**
 * Get general health information based on symptoms or conditions
 * Uses Groq AI to provide educational health information
 *
 * @param {string} query - Health-related query or symptoms
 * @returns {Promise<Object>} AI-generated health information with disclaimer
 */
const getHealthInfo = async (query) => {
  try {
    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    const systemPrompt = `You are a helpful medical information assistant. Provide general health information based on the user's query. 

IMPORTANT RULES:
- Provide factual, educational health information only
- Always include a disclaimer that this is not medical advice
- Encourage consulting a healthcare professional for personal medical concerns
- Be concise and clear
- Do not diagnose conditions definitively
- Use layperson-friendly language`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Provide general health information about: ${query}`,
        },
      ],
      model: "llama3-8b-8192",
      temperature: 0.5,
      max_tokens: 2048,
    });

    const response = completion.choices[0]?.message?.content;

    return {
      information: response,
      query,
      disclaimer:
        "This information is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider.",
    };
  } catch (error) {
    console.error("Groq Health Info Error:", error.message);
    return {
      information: null,
      error: error.message || "Failed to retrieve health information",
      query,
    };
  }
};

module.exports = {
  generatePrescription,
  getHealthInfo,
};
