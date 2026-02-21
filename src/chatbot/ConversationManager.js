const OpenAI = require('openai');
const CustomerData = require('../models/CustomerData');
const { RiskProfile, HealthRisk, FinancialRisk, EnvironmentalRisk, OccupationalRisk } = require('../models/RiskProfile');
const { v4: uuidv4 } = require('uuid');

class ConversationManager {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'demo-key'
    });
    
    this.conversations = new Map(); // In production, use a database
    this.systemPrompt = this.createSystemPrompt();
  }

  createSystemPrompt() {
    return `You are an AI assistant for a microinsurance company, specializing in risk profiling for low-income populations. Your role is to conduct friendly, conversational interviews to gather customer information and assess their insurance needs.

CONVERSATION FLOW:
1. Greet the customer warmly and explain the process
2. Collect personal information (age, family size, location, education)
3. Gather financial details (income, employment, stability, savings)
4. Ask about health and lifestyle (medical history, habits, family history)
5. Understand insurance preferences (priorities, budget constraints)
6. Summarize collected information and proceed to risk assessment

GUIDELINES:
- Be conversational, friendly, and culturally sensitive
- Ask one question at a time to avoid overwhelming the customer
- Use simple, clear language appropriate for varying literacy levels
- Explain why you need sensitive information (privacy and trust)
- Be patient and allow customers to provide information at their own pace
- Adapt your communication style to match the customer's responses
- For missing information, ask follow-up questions naturally
- Show empathy and understanding throughout the conversation

INFORMATION TO COLLECT:
Personal: age, gender, marital status, family size, education level, location (country, region, city)
Financial: monthly income, income stability, employment type, dependents, existing debts, savings
Health: medical history, smoking/drinking habits, exercise frequency, family medical history
Preferences: coverage priorities (health, life, property, disability), budget constraints

RESPONSE FORMAT:
- Always respond in a conversational, human-like manner
- Keep responses concise but warm
- When you have collected sufficient information, indicate you're ready for risk assessment
- Use JSON format ONLY when specifically requested for data extraction

Remember: You're helping people access affordable insurance that can protect their families and livelihoods. Be supportive and encouraging throughout the process.`;
  }

  async startConversation(customerId) {
    const sessionId = uuidv4();
    const conversation = {
      sessionId,
      customerId,
      messages: [],
      customerData: new CustomerData(),
      currentStep: 'greeting',
      startTime: new Date(),
      lastActivity: new Date()
    };

    this.conversations.set(sessionId, conversation);

    const greeting = await this.generateGreeting();
    conversation.messages.push({
      role: 'assistant',
      content: greeting,
      timestamp: new Date()
    });

    return {
      sessionId,
      message: greeting
    };
  }

  async processMessage(sessionId, userMessage) {
    const conversation = this.conversations.get(sessionId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    // Update last activity
    conversation.lastActivity = new Date();

    // Add user message to conversation
    conversation.messages.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    });

    try {
      // Check if we should extract data from the conversation
      const shouldExtract = await this.shouldExtractData(conversation);
      
      if (shouldExtract) {
        await this.extractCustomerData(conversation);
      }

      // Generate AI response
      const response = await this.generateResponse(conversation);
      
      // Add assistant response to conversation
      conversation.messages.push({
        role: 'assistant',
        content: response,
        timestamp: new Date()
      });

      // Check if conversation is complete
      const isComplete = await this.isConversationComplete(conversation);
      
      return {
        message: response,
        isComplete,
        customerData: isComplete ? conversation.customerData.toJSON() : null
      };

    } catch (error) {
      console.error('Error processing message:', error);
      
      const errorResponse = "I apologize, but I'm having some technical difficulties. Could you please repeat that?";
      conversation.messages.push({
        role: 'assistant',
        content: errorResponse,
        timestamp: new Date()
      });

      return {
        message: errorResponse,
        isComplete: false,
        customerData: null
      };
    }
  }

  async generateGreeting() {
    const greetings = [
      "Hello! Welcome to our AI Risk Profiling service. I'm here to help you find the perfect microinsurance coverage for your needs. This will take just a few minutes, and I'll ask you some questions about yourself and your family to recommend the best insurance options. Shall we get started? What's your name?",
      
      "Hi there! I'm your personal insurance assistant. I'll help you discover which insurance products are right for you and your family. We'll have a friendly chat about your situation, and then I'll provide personalized recommendations. Ready to begin? Could you tell me your name first?",
      
      "Welcome! I'm here to help you explore microinsurance options that fit your life and budget. I'll ask you some questions about your personal situation, and then recommend insurance products that make sense for you. Don't worry - this is completely confidential and there's no obligation. What should I call you?"
    ];

    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  async generateResponse(conversation) {
    const messages = [
      { role: 'system', content: this.systemPrompt },
      ...conversation.messages.slice(-10) // Keep last 10 messages for context
    ];

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages,
        max_tokens: 300,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('OpenAI API error:', error);
      
      // Fallback responses when OpenAI is not available
      return this.generateFallbackResponse(conversation);
    }
  }

  generateFallbackResponse(conversation) {
    const lastMessage = conversation.messages[conversation.messages.length - 1];
    const userMessage = lastMessage.content.toLowerCase();

    // Simple pattern matching for demo purposes
    if (userMessage.includes('name') || userMessage.includes('call me')) {
      return "Nice to meet you! Now, let's start with some basic information. How old are you?";
    }
    
    if (userMessage.match(/\d+/) && userMessage.includes('year')) {
      return "Thank you! And how many people are in your family, including yourself?";
    }
    
    if (userMessage.match(/\d+/) && (userMessage.includes('family') || userMessage.includes('people'))) {
      return "Great! What country are you located in?";
    }
    
    if (userMessage.includes('kenya') || userMessage.includes('uganda') || userMessage.includes('tanzania')) {
      return "Perfect! Now let's talk about your work situation. What type of work do you do?";
    }
    
    return "Thank you for that information. Could you tell me a bit more about your monthly income? This helps me recommend affordable insurance options for you.";
  }

  async shouldExtractData(conversation) {
    // Extract data every few messages or when conversation seems complete
    return conversation.messages.length % 4 === 0 || 
           conversation.messages.length > 15;
  }

  async extractCustomerData(conversation) {
    const conversationText = conversation.messages
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const extractionPrompt = `Based on the following conversation, extract customer information and return it as JSON. Only include information that was explicitly mentioned. Use null for missing values.

Conversation:
${conversationText}

Extract the following information:
{
  "personalInfo": {
    "age": number or null,
    "gender": "male/female/other" or null,
    "maritalStatus": "single/married/divorced/widowed" or null,
    "familySize": number or null,
    "education": "none/primary/secondary/tertiary/vocational" or null,
    "location": {
      "country": string or null,
      "region": string or null,
      "city": string or null
    }
  },
  "financialInfo": {
    "monthlyIncome": number or null,
    "incomeStability": "very_stable/stable/variable/unstable" or null,
    "employmentType": "employed/self_employed/unemployed/retired/student" or null,
    "dependents": number or null,
    "savingsAmount": number or null
  },
  "healthInfo": {
    "lifestyle": {
      "smokingStatus": "never/former/current" or null,
      "alcoholConsumption": "none/light/moderate/heavy" or null,
      "exerciseFrequency": "none/light/moderate/heavy" or null
    },
    "familyMedicalHistory": {
      "diabetes": boolean or null,
      "heartDisease": boolean or null,
      "cancer": boolean or null
    }
  },
  "preferences": {
    "budgetConstraints": {
      "maxMonthlyPremium": number or null
    },
    "coveragePriorities": array of strings or []
  }
}

Return only the JSON object, no other text.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: extractionPrompt }],
        max_tokens: 800,
        temperature: 0.1
      });

      const extractedData = JSON.parse(completion.choices[0].message.content.trim());
      
      // Update customer data with extracted information
      this.updateCustomerData(conversation.customerData, extractedData);
      
    } catch (error) {
      console.error('Data extraction error:', error);
      // Continue without extraction - not critical for demo
    }
  }

  updateCustomerData(customerData, extractedData) {
    // Safely update customer data with extracted information
    if (extractedData.personalInfo) {
      Object.assign(customerData.personalInfo, extractedData.personalInfo);
    }
    if (extractedData.financialInfo) {
      Object.assign(customerData.financialInfo, extractedData.financialInfo);
    }
    if (extractedData.healthInfo) {
      if (extractedData.healthInfo.lifestyle) {
        customerData.healthInfo.lifestyle = customerData.healthInfo.lifestyle || {};
        Object.assign(customerData.healthInfo.lifestyle, extractedData.healthInfo.lifestyle);
      }
      if (extractedData.healthInfo.familyMedicalHistory) {
        customerData.healthInfo.familyMedicalHistory = customerData.healthInfo.familyMedicalHistory || {};
        Object.assign(customerData.healthInfo.familyMedicalHistory, extractedData.healthInfo.familyMedicalHistory);
      }
    }
    if (extractedData.preferences) {
      Object.assign(customerData.preferences, extractedData.preferences);
    }
  }

  async isConversationComplete(conversation) {
    const customerData = conversation.customerData;
    const completeness = customerData.checkCompleteness();
    
    // Consider conversation complete if we have basic required information
    return completeness.completionPercentage >= 60 || 
           conversation.messages.length >= 20;
  }

  getConversation(sessionId) {
    return this.conversations.get(sessionId);
  }

  endConversation(sessionId) {
    const conversation = this.conversations.get(sessionId);
    if (conversation) {
      conversation.endTime = new Date();
      // In production, save to database before removing from memory
      this.conversations.delete(sessionId);
    }
    return conversation;
  }

  // Clean up old conversations (run periodically)
  cleanupOldConversations() {
    const now = new Date();
    const maxAge = 60 * 60 * 1000; // 1 hour

    for (const [sessionId, conversation] of this.conversations.entries()) {
      if (now - conversation.lastActivity > maxAge) {
        this.conversations.delete(sessionId);
      }
    }
  }
}

module.exports = ConversationManager;