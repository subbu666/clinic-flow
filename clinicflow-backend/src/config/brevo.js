const SibApiV3Sdk = require("sib-api-v3-sdk");

/**
 * Configure Brevo (Sendinblue) API client
 * Returns a configured transactional email API instance
 */
const configureBrevo = () => {
  const client = SibApiV3Sdk.ApiClient.instance;
  const apiKey = client.authentications["api-key"];
  apiKey.apiKey = process.env.BREVO_API_KEY;

  return new SibApiV3Sdk.TransactionalEmailsApi();
};

module.exports = configureBrevo;
