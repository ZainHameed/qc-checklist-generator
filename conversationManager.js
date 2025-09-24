const fs = require('fs').promises;
const path = require('path');

class ConversationManager {
  constructor(storagePath = './conversations.json') {
    this.storagePath = storagePath;
    this.conversations = new Map();
    this.maxMessages = 20; // Maximum messages to keep per conversation
    this.loadConversations();
  }

  // Load conversations from file
  async loadConversations() {
    try {
      const data = await fs.readFile(this.storagePath, 'utf8');
      const conversations = JSON.parse(data);
      this.conversations = new Map(Object.entries(conversations));
      console.log(`Loaded ${this.conversations.size} conversations from storage`);
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('No existing conversations found, starting fresh');
        this.conversations = new Map();
      } else {
        console.error('Error loading conversations:', error);
        this.conversations = new Map();
      }
    }
  }

  // Save conversations to file
  async saveConversations() {
    try {
      const conversationsObj = Object.fromEntries(this.conversations);
      await fs.writeFile(this.storagePath, JSON.stringify(conversationsObj, null, 2));
    } catch (error) {
      console.error('Error saving conversations:', error);
    }
  }

  // Get or create conversation
  getConversation(sessionId) {
    if (!this.conversations.has(sessionId)) {
      this.conversations.set(sessionId, []);
    }
    return this.conversations.get(sessionId);
  }

  // Add message to conversation
  async addMessage(sessionId, role, content) {
    const conversation = this.getConversation(sessionId);
    const message = {
      role,
      content,
      timestamp: new Date().toISOString(),
      id: Date.now() + Math.random().toString(36).substr(2, 9)
    };

    conversation.push(message);

    // Keep only the last maxMessages
    if (conversation.length > this.maxMessages) {
      conversation.splice(0, conversation.length - this.maxMessages);
    }

    // Save to file
    await this.saveConversations();
    return message;
  }

  // Format conversation history for AI context
  formatConversationHistory(messages, maxContextLength = 2000) {
    if (messages.length === 0) return '';

    let formattedHistory = '';
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      const messageText = `${message.role}: ${message.content}`;
      
      if ((formattedHistory + messageText).length > maxContextLength) {
        break;
      }
      formattedHistory = messageText + '\n' + formattedHistory;
    }

    return formattedHistory.trim();
  }

  // Create context prompt with conversation history
  createContextPrompt(sessionId, userMessage, maxContextLength = 2000) {
    const conversation = this.getConversation(sessionId);
    const history = this.formatConversationHistory(conversation, maxContextLength);
    
    if (history) {
      return `Previous conversation:\n${history}\n\nUser: ${userMessage}`;
    }
    
    return userMessage;
  }

  // Get conversation history
  getConversationHistory(sessionId) {
    return this.getConversation(sessionId);
  }

  // Clear conversation
  async clearConversation(sessionId) {
    this.conversations.delete(sessionId);
    await this.saveConversations();
  }

  // Get all conversations summary
  getAllConversations() {
    return Array.from(this.conversations.keys()).map(sessionId => ({
      sessionId,
      messageCount: this.conversations.get(sessionId).length,
      lastActivity: this.conversations.get(sessionId).length > 0 
        ? this.conversations.get(sessionId)[this.conversations.get(sessionId).length - 1].timestamp
        : null,
      preview: this.conversations.get(sessionId).length > 0 
        ? this.conversations.get(sessionId)[0].content.substring(0, 100) + '...'
        : 'No messages'
    }));
  }

  // Clean up old conversations (older than 7 days)
  async cleanupOldConversations() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let cleanedCount = 0;

    for (const [sessionId, conversation] of this.conversations.entries()) {
      if (conversation.length > 0) {
        const lastMessage = conversation[conversation.length - 1];
        const lastActivity = new Date(lastMessage.timestamp);
        
        if (lastActivity < sevenDaysAgo) {
          this.conversations.delete(sessionId);
          cleanedCount++;
        }
      }
    }

    if (cleanedCount > 0) {
      await this.saveConversations();
      console.log(`Cleaned up ${cleanedCount} old conversations`);
    }

    return cleanedCount;
  }
}

module.exports = ConversationManager;
