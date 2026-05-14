const Groq = require("groq-sdk");

/**
 * Configure Groq AI client
 * Returns a configured Groq SDK instance for AI-powered features
 */
const configureGroq = () => {
  return new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });
};

module.exports = configureGroq;
