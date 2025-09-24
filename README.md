# AI Agent with Conversation Context

This AI agent now supports conversation memory and context, allowing it to maintain chat history and provide contextual responses.

## 🚀 Features

- **Conversation Memory**: Maintains chat history for ongoing conversations
- **Session Management**: Multiple independent conversation sessions
- **Persistent Storage**: Conversations are saved to disk and survive server restarts
- **Context-Aware Responses**: AI uses conversation history to provide better responses
- **Automatic Cleanup**: Old conversations are automatically cleaned up after 7 days
- **Memory Management**: Limits conversation length to prevent context overflow

## 📁 File Structure

```
ai-agent-backend/
├── server.js                 # Main server with conversation endpoints
├── conversationManager.js    # Conversation management logic
├── conversations.json        # Persistent conversation storage (auto-created)
└── .env                      # Environment variables
```

## 🔧 API Endpoints

### Chat with Context

```http
POST /api/chat
Content-Type: application/json

{
  "message": "Hello, how are you?",
  "sessionId": "user123",  // Optional, auto-generated if not provided
  "model": "llama3.2:3b"   // Optional, uses default if not provided
}
```

**Response:**

```json
{
  "reply": "Hello! I'm doing well, thank you for asking. How can I help you today?",
  "sessionId": "user123",
  "conversationLength": 2
}
```

### Get Conversation History

```http
GET /api/conversation/:sessionId
```

**Response:**

```json
{
  "sessionId": "user123",
  "messages": [
    {
      "role": "user",
      "content": "Hello, how are you?",
      "timestamp": "2025-08-27T11:09:39.304Z",
      "id": "1234567890abc"
    },
    {
      "role": "assistant",
      "content": "Hello! I'm doing well, thank you for asking.",
      "timestamp": "2025-08-27T11:09:40.123Z",
      "id": "1234567890def"
    }
  ],
  "length": 2
}
```

### Clear Conversation

```http
DELETE /api/conversation/:sessionId
```

### List All Conversations

```http
GET /api/conversations
```

### Cleanup Old Conversations

```http
POST /api/conversations/cleanup
```

## 🎯 How It Works

### 1. **Session Management**

- Each conversation is identified by a unique `sessionId`
- If no `sessionId` is provided, a default one is used
- Multiple users can have independent conversations

### 2. **Context Creation**

The AI receives a context prompt that includes:

```
Previous conversation:
user: Hello, how are you?
assistant: Hello! I'm doing well, thank you for asking.

User: What's the weather like?
```

### 3. **Memory Management**

- Maximum 20 messages per conversation (configurable)
- Context length limited to 2000 characters (configurable)
- Old conversations automatically cleaned up after 7 days

### 4. **Persistent Storage**

- Conversations are saved to `conversations.json`
- Survives server restarts
- Automatic backup and recovery

## 🛠️ Usage Examples

### Basic Chat with Context

```javascript
// First message
const response1 = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: 'My name is John',
    sessionId: 'john_session',
  }),
});

// Second message (AI will remember the name)
const response2 = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: "What's my name?",
    sessionId: 'john_session', // Same session ID
  }),
});
// AI will respond: "Your name is John"
```

### Frontend Integration

```javascript
class ChatClient {
  constructor(sessionId = null) {
    this.sessionId = sessionId || this.generateSessionId();
  }

  async sendMessage(message) {
    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message,
        sessionId: this.sessionId,
      }),
    });

    return await response.json();
  }

  async getHistory() {
    const response = await fetch(
      `http://localhost:3000/api/conversation/${this.sessionId}`
    );
    return await response.json();
  }

  generateSessionId() {
    return (
      'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    );
  }
}

// Usage
const chat = new ChatClient();
await chat.sendMessage('Hello!');
await chat.sendMessage('Remember my name is Alice');
await chat.sendMessage("What's my name?"); // AI will remember: "Alice"
```

## ⚙️ Configuration

### Environment Variables

```bash
# .env file
OPENAI_API_KEY=your_api_key_here
```

### Conversation Manager Settings

```javascript
// In conversationManager.js
class ConversationManager {
  constructor(storagePath = './conversations.json') {
    this.maxMessages = 20; // Max messages per conversation
    this.maxContextLength = 2000; // Max context length in characters
  }
}
```

## 🧪 Testing

### Start the Server

```bash
cd ai-agent-backend
node server.js
```

### Test with Frontend

1. Open `ai-agent-frontend/chat-with-context.html` in your browser
2. Start chatting - the AI will remember your conversation
3. Try asking follow-up questions to test context

### Test with curl

```bash
# Start a conversation
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello", "sessionId": "test123"}'

# Continue the conversation
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What did I just say?", "sessionId": "test123"}'

# Get conversation history
curl http://localhost:3000/api/conversation/test123
```

## 🔄 Advanced Features

### Custom Context Length

```javascript
// In conversationManager.js, modify the createContextPrompt call:
const contextPrompt = conversationManager.createContextPrompt(
  sessionId,
  userMessage,
  3000
); // 3000 chars
```

### Custom Message Limit

```javascript
// In conversationManager.js, modify the constructor:
this.maxMessages = 50; // Keep 50 messages instead of 20
```

### Custom Cleanup Period

```javascript
// In conversationManager.js, modify cleanupOldConversations:
const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days
```

## 🚨 Important Notes

1. **Memory Limits**: Be mindful of context length limits to prevent API errors
2. **Session IDs**: Use unique session IDs for different users/conversations
3. **Cleanup**: Old conversations are automatically cleaned up to save storage
4. **Error Handling**: The system gracefully handles missing conversations and API errors
5. **Security**: Consider implementing authentication for production use

## 🔮 Future Enhancements

- [ ] Database storage (PostgreSQL, MongoDB)
- [ ] User authentication and authorization
- [ ] Conversation search and filtering
- [ ] Export conversation history
- [ ] Conversation analytics
- [ ] Multi-modal context (images, files)
- [ ] Real-time conversation updates
- [ ] Conversation templates and presets
