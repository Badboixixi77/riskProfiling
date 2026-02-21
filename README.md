# 🤖 AI Risk Profiling Chatbot for Microinsurance

An intelligent conversational AI system that conducts risk profiling assessments for microinsurance customers through natural language interactions. Built with OpenAI GPT integration, comprehensive risk assessment algorithms, and personalized insurance recommendations.

![Chatbot Demo](https://img.shields.io/badge/Status-Live%20Demo-brightgreen)
![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--3.5-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 🌟 Features

### 💬 **Conversational AI Interface**
- **Natural language conversations** powered by OpenAI GPT-3.5
- **Real-time chat interface** with typing indicators and message bubbles
- **Intelligent data extraction** from conversational text
- **Context-aware responses** that remember conversation history
- **Fallback responses** when OpenAI is unavailable

### 🎯 **Risk Assessment Engine**
- **Multi-dimensional risk analysis** across 4 categories:
  - 🏥 **Health Risk**: Medical history, lifestyle factors, family history
  - 💰 **Financial Risk**: Income stability, debt levels, employment status
  - 🌍 **Environmental Risk**: Geographic location, climate factors
  - 💼 **Occupational Risk**: Job type, workplace safety, income variability
- **Weighted risk scoring** with confidence levels
- **Comprehensive risk profiling** with detailed recommendations

### 🛡️ **Insurance Recommendations**
- **Personalized product matching** based on risk profiles
- **Dynamic premium calculation** with risk multipliers and discounts
- **Eligibility checking** with detailed explanations
- **Suitability scoring** and ranking algorithms
- **Budget optimization** for affordable coverage options

### 🎨 **Modern Web Interface**
- **Responsive design** that works on desktop and mobile
- **WhatsApp-style chat interface** for familiar user experience
- **Real-time status indicators** and smooth animations
- **Comprehensive results dashboard** with visual risk breakdowns
- **Glassmorphism design** with gradient backgrounds

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- OpenAI API key (optional but recommended)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-risk-profiling-chatbot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env and add your OpenAI API key
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Start the server**
   ```bash
   npm run web
   ```

5. **Open your browser**
   ```
   http://localhost:3000
   ```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Server Configuration
PORT=3000
NODE_ENV=development
```

### OpenAI Setup

1. **Get an API key** from [OpenAI Platform](https://platform.openai.com/)
2. **Add it to your `.env` file**
3. **Restart the server**

**Note**: The chatbot works without OpenAI using intelligent fallback responses, but the full conversational experience requires an API key.

## 📁 Project Structure

```
ai-risk-profiling-chatbot/
├── src/
│   ├── models/                 # Data models and validation
│   │   ├── CustomerData.js     # Customer information model
│   │   ├── RiskProfile.js      # Risk assessment model
│   │   ├── InsuranceProduct.js # Insurance product model
│   │   └── __tests__/          # Model unit tests
│   ├── chatbot/
│   │   └── ConversationManager.js # AI conversation handling
│   ├── utils/
│   │   └── validation.js       # Validation utilities
│   ├── server.js              # Express server and API routes
│   └── demo.js                # Command-line demo script
├── public/
│   ├── index.html             # Main web interface
│   ├── style.css              # Responsive CSS styling
│   └── script.js              # Frontend JavaScript
├── .kiro/specs/               # Technical specifications
│   └── ai-risk-profiling-chatbot/
│       ├── requirements.md    # System requirements
│       ├── design.md          # Architecture design
│       └── tasks.md           # Implementation tasks
└── package.json               # Dependencies and scripts
```

## 🎮 Usage

### 1. **Start a Conversation**
- Click "Start Conversation" on the homepage
- The AI will greet you and explain the process

### 2. **Natural Conversation**
Chat naturally about your:
- **Personal details**: Age, family size, location
- **Financial situation**: Income, employment, savings
- **Health information**: Medical history, lifestyle
- **Insurance preferences**: Coverage priorities, budget

### 3. **Automatic Assessment**
The AI will:
- Extract information from your responses
- Conduct multi-dimensional risk analysis
- Generate personalized recommendations

### 4. **Review Results**
Get detailed:
- Risk profile breakdown
- Insurance product recommendations
- Premium calculations
- Eligibility explanations

## 🧪 Testing

### Run Unit Tests
```bash
npm test
```

### Run Demo Script
```bash
node src/demo.js
```

### Test Coverage
- **62 comprehensive unit tests**
- **CustomerData model**: Validation, sanitization, completeness
- **RiskProfile model**: Risk calculation, scoring, recommendations
- **InsuranceProduct model**: Eligibility, premium calculation, suitability

## 🏗️ Architecture

### **Microservices Design**
- **Conversation Manager**: Handles AI interactions and data extraction
- **Risk Assessment Engine**: Multi-dimensional risk analysis
- **Insurance Recommender**: Product matching and recommendations
- **Data Models**: Comprehensive validation and business logic

### **Technology Stack**
- **Backend**: Node.js, Express.js
- **AI Integration**: OpenAI GPT-3.5 Turbo
- **Validation**: Joi schema validation
- **Testing**: Jest testing framework
- **Frontend**: Vanilla JavaScript, CSS3, HTML5

### **API Endpoints**
- `POST /api/chat/start` - Start new conversation
- `POST /api/chat/message` - Send message to chatbot
- `POST /api/chat/end` - End conversation
- `POST /api/assess-risk` - Assess customer risk profile
- `POST /api/get-recommendations` - Get insurance recommendations

## 📊 Sample Insurance Products

The system includes three sample microinsurance products:

1. **Family Health Plus** (Health Insurance)
   - Coverage: KES 100,000
   - Premium: From KES 450/month
   - Features: Simplified claims, comprehensive coverage

2. **Family Life Protection** (Life Insurance)
   - Coverage: KES 500,000
   - Premium: From KES 280/month
   - Features: Term life, accidental death benefit

3. **Property Shield Basic** (Property Insurance)
   - Coverage: KES 200,000
   - Premium: From KES 320/month
   - Features: Fire, theft, natural disaster protection

## 🎯 Key Algorithms

### **Risk Scoring**
- **Health Risk**: Age factors, medical history, lifestyle assessment
- **Financial Risk**: Income analysis, debt-to-income ratios, employment stability
- **Environmental Risk**: Geographic and climate risk factors
- **Occupational Risk**: Job category and workplace safety evaluation

### **Premium Calculation**
- **Base premium** with risk multipliers
- **Discount application** for low-risk customers
- **Budget optimization** for affordability
- **Dynamic pricing** based on individual risk factors

### **Recommendation Engine**
- **Eligibility filtering** based on age, income, risk scores
- **Suitability scoring** considering coverage match and affordability
- **Ranking algorithms** for optimal product ordering
- **Explanation generation** for transparent recommendations

## 🔒 Security & Privacy

- **Data encryption** for sensitive customer information
- **Input validation** and sanitization
- **Consent management** for data usage
- **Session-based** conversation storage
- **No persistent storage** of personal data in demo

## 🌍 Microinsurance Focus

Designed specifically for **low-income populations** with:
- **Affordable premium calculations**
- **Simple, accessible language**
- **Cultural sensitivity** and localization support
- **Mobile-first responsive design**
- **Low-bandwidth optimization**

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenAI** for GPT-3.5 Turbo API
- **Microinsurance industry** research and best practices
- **Open source community** for excellent libraries and tools

## 📞 Support

For questions, issues, or contributions:
- **Create an issue** on GitHub
- **Check the documentation** in `.kiro/specs/`
- **Run the demo** with `node src/demo.js`

---

**Built with ❤️ for accessible microinsurance through AI conversation**