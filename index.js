const path = require('path');
const express = require('express');
const { SessionsClient } = require('@google-cloud/dialogflow');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

// Load credentials from environment variable
const credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS);
const projectId = credentials.project_id;

const sessionClient = new SessionsClient({ credentials });

app.post('/chat', async (req, res) => {
  try {
    const { message, sessionId, isEvent } = req.body;

    const sessionPath = sessionClient.projectAgentSessionPath(
      projectId,
      sessionId || 'default-session'
    );

    const request = {
      session: sessionPath,
      queryInput: isEvent
        ? { event: { name: message, languageCode: 'en' } }
        : { text:  { text: message, languageCode: 'en' } }
    };

    const [response] = await sessionClient.detectIntent(request);
    const result = response.queryResult;

    const messages = [];
    const chips = [];

    result.fulfillmentMessages.forEach(msg => {
      if (msg.text?.text?.length) {
        msg.text.text.forEach(t => { if (t.trim()) messages.push(t); });
      }
      if (msg.quickReplies?.quickReplies?.length) {
        chips.push(...msg.quickReplies.quickReplies);
      }
      if (msg.payload?.fields?.richContent) {
        // handle rich content chips if any
      }
    });

    if (messages.length === 0 && result.fulfillmentText) {
      messages.push(result.fulfillmentText);
    }

    res.json({ messages, chips });

  } catch (err) {
    console.error('Dialogflow error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/', (req, res) => res.send('MatriBot backend is running ✅'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`MatriBot backend running on port ${PORT}`));