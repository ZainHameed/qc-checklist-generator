require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const ConversationManager = require('./conversationManager');

const app = express();
app.use(cors());
app.use(express.json());

// Ollama configuration
const OLLAMA_BASE_URL = 'http://ai.rolustech.com:11434';
const DEFAULT_MODEL = 'llama3.2:3b';

// Initialize conversation manager
const conversationManager = new ConversationManager();

app.post('/api/chat', async (req, res) => {
  const userMessage = req.body.message;
  const model = req.body.model || DEFAULT_MODEL;
  const sessionId = req.body.sessionId || 'default';

  try {
    // Add user message to conversation history
    await conversationManager.addMessage(sessionId, 'user', userMessage);

    // Build chat messages with full conversation history
    const history = conversationManager.getConversationHistory(sessionId);
    const messages = [
      {
        role: 'system',
        content:
          'You are a helpful assistant. Continue the conversation based on the prior messages. Be concise.',
      },
      ...history.map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      })),
    ];

    const response = await axios.post(`${OLLAMA_BASE_URL}/api/chat`, {
      model: model,
      messages,
      stream: false,
    });

    const aiResponse =
      response.data?.message?.content || response.data?.response || '';

    // Add AI response to conversation history
    await conversationManager.addMessage(sessionId, 'assistant', aiResponse);

    res.json({
      reply: aiResponse,
      sessionId: sessionId,
      conversationLength:
        conversationManager.getConversationHistory(sessionId).length,
    });
  } catch (error) {
    console.error('Ollama API Error:', error.response?.data || error.message);
    res.status(500).json({
      reply: 'Error: ' + (error.response?.data?.error || error.message),
    });
  }
});

// Endpoint to get conversation history
app.get('/api/conversation/:sessionId', (req, res) => {
  const sessionId = req.params.sessionId;
  const conversation = conversationManager.getConversationHistory(sessionId);

  res.json({
    sessionId: sessionId,
    messages: conversation,
    length: conversation.length,
  });
});

// Endpoint to clear conversation history
app.delete('/api/conversation/:sessionId', async (req, res) => {
  const sessionId = req.params.sessionId;
  await conversationManager.clearConversation(sessionId);

  res.json({
    message: 'Conversation cleared successfully',
    sessionId: sessionId,
  });
});

// Endpoint to list all active conversations
app.get('/api/conversations', (req, res) => {
  const conversations = conversationManager.getAllConversations();

  res.json({
    conversations: conversations,
    totalConversations: conversations.length,
  });
});

// Endpoint to cleanup old conversations
app.post('/api/conversations/cleanup', async (req, res) => {
  try {
    const cleanedCount = await conversationManager.cleanupOldConversations();
    res.json({
      message: `Cleaned up ${cleanedCount} old conversations`,
      cleanedCount: cleanedCount,
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to cleanup conversations: ' + error.message,
    });
  }
});

// Endpoint to list available models
app.get('/api/models', async (req, res) => {
  try {
    const response = await axios.get(`${OLLAMA_BASE_URL}/api/tags`);
    res.json({ models: response.data.models });
  } catch (error) {
    console.error(
      'Error fetching models:',
      error.response?.data || error.message
    );
    res.status(500).json({
      error:
        'Failed to fetch models: ' +
        (error.response?.data?.error || error.message),
    });
  }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await axios.get(`${OLLAMA_BASE_URL}/api/tags`);
    res.json({ status: 'healthy', ollama: 'connected' });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      ollama: 'disconnected',
      error: error.message,
    });
  }
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  console.log(`Connected to Ollama at ${OLLAMA_BASE_URL}`);
  console.log(`Default model: ${DEFAULT_MODEL}`);
});
