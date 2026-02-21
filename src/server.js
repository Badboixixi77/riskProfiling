const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const CustomerData = require('./models/CustomerData');
const { RiskProfile, HealthRisk, FinancialRisk, EnvironmentalRisk, OccupationalRisk } = require('./models/RiskProfile');
const InsuranceProduct = require('./models/InsuranceProduct');
const ConversationManager = require('./chatbot/ConversationManager');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize conversation manager
const conversationManager = new ConversationManager();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Sample insurance products (same as before)
const insuranceProducts = [
  new InsuranceProduct({
    name: 'Family Health Plus',
    category: 'health',
    description: 'Comprehensive health coverage for families',
    provider: 'MicroHealth Kenya',
    coverage: {
      coverageAmount: 100000,
      deductible: 2000,
      coverageTypes: ['hospitalization', 'outpatient', 'maternity', 'dental'],
      exclusions: ['cosmetic_surgery', 'experimental_treatments'],
      benefits: ['emergency_care', 'preventive_care', 'specialist_consultations']
    },
    pricing: {
      basePremium: 450,
      riskMultipliers: [
        { condition: 'age_above', factor: 1.3, threshold: 40 },
        { condition: 'health_risk_high', factor: 1.8 },
        { condition: 'has_medical_condition', factor: 1.2, condition_value: 'asthma' }
      ],
      discounts: [
        { condition: 'low_risk', type: 'percentage', value: 15 },
        { condition: 'family_discount', type: 'percentage', value: 12 },
        { condition: 'stable_income', type: 'percentage', value: 8 }
      ],
      paymentOptions: ['monthly', 'quarterly', 'annually'],
      currency: 'KES'
    },
    eligibility: {
      ageRange: { min: 18, max: 70 },
      incomeRange: { min: 5000, max: 100000 },
      riskScoreRange: { min: 0, max: 75 }
    },
    features: {
      claimProcess: 'simplified',
      customerSupport: ['phone', 'email', 'whatsapp'],
      renewalTerms: 'annually',
      waitingPeriod: 30,
      gracePeriod: 30
    }
  }),
  
  new InsuranceProduct({
    name: 'Family Life Protection',
    category: 'life',
    description: 'Term life insurance for family breadwinners',
    provider: 'SecureLife Kenya',
    coverage: {
      coverageAmount: 500000,
      deductible: 0,
      coverageTypes: ['death_benefit', 'accidental_death'],
      exclusions: ['suicide_first_year', 'war_related_death'],
      benefits: ['lump_sum_payout', 'funeral_expenses']
    },
    pricing: {
      basePremium: 280,
      riskMultipliers: [
        { condition: 'age_above', factor: 1.5, threshold: 35 },
        { condition: 'health_risk_high', factor: 2.2 }
      ],
      discounts: [
        { condition: 'young_age', type: 'percentage', value: 20 },
        { condition: 'low_risk', type: 'percentage', value: 18 }
      ],
      paymentOptions: ['monthly', 'annually'],
      currency: 'KES'
    },
    eligibility: {
      ageRange: { min: 18, max: 65 },
      incomeRange: { min: 3000, max: 200000 },
      riskScoreRange: { min: 0, max: 80 }
    },
    features: {
      claimProcess: 'standard',
      customerSupport: ['phone', 'email'],
      renewalTerms: 'annually',
      waitingPeriod: 0,
      gracePeriod: 31
    }
  }),

  new InsuranceProduct({
    name: 'Property Shield Basic',
    category: 'property',
    description: 'Essential property protection for homes and belongings',
    provider: 'SafeGuard Insurance',
    coverage: {
      coverageAmount: 200000,
      deductible: 5000,
      coverageTypes: ['fire', 'theft', 'natural_disasters'],
      exclusions: ['war', 'nuclear_damage', 'wear_and_tear'],
      benefits: ['replacement_cost', 'temporary_accommodation']
    },
    pricing: {
      basePremium: 320,
      riskMultipliers: [
        { condition: 'environmental_risk_high', factor: 1.6 }
      ],
      discounts: [
        { condition: 'low_risk', type: 'percentage', value: 10 }
      ],
      paymentOptions: ['monthly', 'annually'],
      currency: 'KES'
    },
    eligibility: {
      ageRange: { min: 18, max: 80 },
      incomeRange: { min: 8000, max: 150000 },
      riskScoreRange: { min: 0, max: 70 }
    },
    features: {
      claimProcess: 'standard',
      customerSupport: ['phone', 'email'],
      renewalTerms: 'annually',
      waitingPeriod: 7,
      gracePeriod: 30
    }
  })
];

// Chatbot API Routes
app.post('/api/chat/start', async (req, res) => {
  try {
    const { customerId } = req.body;
    const result = await conversationManager.startConversation(customerId || 'anonymous');
    res.json(result);
  } catch (error) {
    console.error('Start conversation error:', error);
    res.status(500).json({ error: 'Failed to start conversation' });
  }
});

app.post('/api/chat/message', async (req, res) => {
  try {
    const { sessionId, message } = req.body;
    
    if (!sessionId || !message) {
      return res.status(400).json({ error: 'Session ID and message are required' });
    }

    const result = await conversationManager.processMessage(sessionId, message);
    res.json(result);
  } catch (error) {
    console.error('Process message error:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

app.post('/api/chat/end', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const conversation = conversationManager.endConversation(sessionId);
    res.json({ success: true, conversation: conversation ? conversation.sessionId : null });
  } catch (error) {
    console.error('End conversation error:', error);
    res.status(500).json({ error: 'Failed to end conversation' });
  }
});

// Risk assessment and recommendations (same as before)
app.post('/api/assess-risk', (req, res) => {
  try {
    const customerData = new CustomerData(req.body);
    
    // Validate customer data
    const validation = customerData.validate();
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'Invalid customer data',
        details: validation.errors
      });
    }

    // Create risk profile based on customer data
    const healthScore = calculateHealthRisk(customerData);
    const financialScore = calculateFinancialRisk(customerData);
    const environmentalScore = calculateEnvironmentalRisk(customerData);
    const occupationalScore = calculateOccupationalRisk(customerData);

    const riskProfile = new RiskProfile({
      customerId: `customer-${Date.now()}`,
      riskDimensions: {
        health: new HealthRisk({
          score: healthScore,
          factors: getHealthFactors(customerData),
          medicalConditions: customerData.healthInfo?.medicalHistory?.map(m => m.condition) || [],
          lifestyleRisks: getLifestyleRisks(customerData),
          familyHistory: getFamilyHistory(customerData)
        }),
        financial: new FinancialRisk({
          score: financialScore,
          factors: getFinancialFactors(customerData),
          incomeStability: customerData.financialInfo?.incomeStability || 'unknown',
          debtToIncomeRatio: calculateDebtToIncomeRatio(customerData),
          savingsRatio: calculateSavingsRatio(customerData),
          employmentRisk: getEmploymentRisk(customerData)
        }),
        environmental: new EnvironmentalRisk({
          score: environmentalScore,
          factors: getEnvironmentalFactors(customerData),
          geographicRisks: getGeographicRisks(customerData),
          climateRisks: getClimateRisks(customerData),
          naturalDisasterRisk: getNaturalDisasterRisk(customerData)
        }),
        occupational: new OccupationalRisk({
          score: occupationalScore,
          factors: getOccupationalFactors(customerData),
          jobCategory: customerData.financialInfo?.employmentType || 'unknown',
          workplaceSafety: getWorkplaceSafety(customerData),
          incomeVariability: getIncomeVariability(customerData)
        })
      },
      metadata: {
        assessmentMethod: 'automated',
        dataQuality: calculateDataQuality(customerData),
        reviewRequired: false
      }
    });

    // Calculate overall scores
    const overallScore = riskProfile.calculateOverallRiskScore();
    const confidence = riskProfile.calculateConfidenceLevel();

    res.json({
      riskProfile: riskProfile.toJSON(),
      overallScore,
      confidence,
      riskCategory: riskProfile.getRiskCategory(),
      recommendations: riskProfile.getRecommendations()
    });

  } catch (error) {
    console.error('Risk assessment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/get-recommendations', (req, res) => {
  try {
    const { customerData, riskProfile } = req.body;
    
    const recommendations = insuranceProducts.map(product => {
      const eligibility = product.checkEligibility(customerData, riskProfile);
      
      if (!eligibility.isEligible) {
        return {
          product: {
            productId: product.productId,
            name: product.name,
            category: product.category,
            description: product.description,
            provider: product.provider
          },
          eligible: false,
          reasons: eligibility.eligibilityChecks.filter(check => !check.passed).map(check => check.reason)
        };
      }

      const premium = product.calculatePremium(customerData, riskProfile);
      const suitability = product.getSuitabilityScore(customerData, riskProfile);
      const explanation = product.generateExplanation(customerData, riskProfile);

      return {
        product: {
          productId: product.productId,
          name: product.name,
          category: product.category,
          description: product.description,
          provider: product.provider,
          coverage: product.coverage,
          features: product.features
        },
        eligible: true,
        premium,
        suitability,
        explanation,
        eligibilityScore: eligibility.eligibilityScore
      };
    });

    // Sort by suitability score (eligible products first, then by score)
    recommendations.sort((a, b) => {
      if (a.eligible && !b.eligible) return -1;
      if (!a.eligible && b.eligible) return 1;
      if (a.eligible && b.eligible) return b.suitability - a.suitability;
      return 0;
    });

    res.json({ recommendations });

  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Risk calculation helper functions (same as before)
function calculateHealthRisk(customerData) {
  let score = 20; // Base score
  
  const age = customerData.personalInfo?.age || 30;
  if (age > 50) score += 20;
  else if (age > 40) score += 10;
  
  const medicalHistory = customerData.healthInfo?.medicalHistory || [];
  score += medicalHistory.length * 15;
  
  const lifestyle = customerData.healthInfo?.lifestyle || {};
  if (lifestyle.smokingStatus === 'current') score += 25;
  if (lifestyle.alcoholConsumption === 'heavy') score += 15;
  if (lifestyle.exerciseFrequency === 'none') score += 10;
  
  return Math.min(100, score);
}

function calculateFinancialRisk(customerData) {
  let score = 15; // Base score
  
  const income = customerData.financialInfo?.monthlyIncome || 0;
  if (income < 5000) score += 30;
  else if (income < 10000) score += 20;
  else if (income < 20000) score += 10;
  
  const stability = customerData.financialInfo?.incomeStability;
  if (stability === 'unstable') score += 25;
  else if (stability === 'variable') score += 15;
  
  const debts = customerData.financialInfo?.existingDebts || [];
  const totalDebt = debts.reduce((sum, debt) => sum + (debt.monthlyPayment || 0), 0);
  const debtRatio = income > 0 ? (totalDebt / income) * 100 : 0;
  if (debtRatio > 40) score += 20;
  else if (debtRatio > 25) score += 10;
  
  return Math.min(100, score);
}

function calculateEnvironmentalRisk(customerData) {
  let score = 25; // Base score
  
  const location = customerData.personalInfo?.location?.country?.toLowerCase();
  if (location === 'kenya') score += 15; // Higher climate risk
  
  return Math.min(100, score);
}

function calculateOccupationalRisk(customerData) {
  let score = 10; // Base score
  
  const employment = customerData.financialInfo?.employmentType;
  if (employment === 'unemployed') score += 40;
  else if (employment === 'self_employed') score += 20;
  else if (employment === 'employed') score += 5;
  
  return Math.min(100, score);
}

// Helper functions for risk factors (same as before)
function getHealthFactors(customerData) {
  const factors = [];
  const medicalHistory = customerData.healthInfo?.medicalHistory || [];
  medicalHistory.forEach(condition => factors.push(condition.condition));
  
  const lifestyle = customerData.healthInfo?.lifestyle || {};
  if (lifestyle.smokingStatus === 'current') factors.push('smoking');
  if (lifestyle.alcoholConsumption === 'heavy') factors.push('heavy_drinking');
  
  return factors;
}

function getFinancialFactors(customerData) {
  const factors = [];
  const debts = customerData.financialInfo?.existingDebts || [];
  if (debts.length > 0) factors.push('existing_debt');
  
  const stability = customerData.financialInfo?.incomeStability;
  if (stability === 'unstable' || stability === 'variable') factors.push('income_instability');
  
  return factors;
}

function getEnvironmentalFactors(customerData) {
  return ['urban_environment', 'climate_variability'];
}

function getOccupationalFactors(customerData) {
  const employment = customerData.financialInfo?.employmentType;
  return employment === 'employed' ? ['office_work'] : ['employment_risk'];
}

function calculateDebtToIncomeRatio(customerData) {
  const income = customerData.financialInfo?.monthlyIncome || 0;
  const debts = customerData.financialInfo?.existingDebts || [];
  const totalDebt = debts.reduce((sum, debt) => sum + (debt.monthlyPayment || 0), 0);
  return income > 0 ? (totalDebt / income) * 100 : 0;
}

function calculateSavingsRatio(customerData) {
  const income = customerData.financialInfo?.monthlyIncome || 0;
  const savings = customerData.financialInfo?.savingsAmount || 0;
  return income > 0 ? (savings / income) * 100 : 0;
}

function calculateDataQuality(customerData) {
  const completeness = customerData.checkCompleteness();
  return completeness.completionPercentage;
}

// Additional helper functions (same as before)
function getLifestyleRisks(customerData) {
  const risks = [];
  const lifestyle = customerData.healthInfo?.lifestyle || {};
  if (lifestyle.smokingStatus === 'current') risks.push('smoking');
  if (lifestyle.alcoholConsumption === 'heavy') risks.push('heavy_drinking');
  return risks;
}

function getFamilyHistory(customerData) {
  const history = [];
  const familyHistory = customerData.healthInfo?.familyMedicalHistory || {};
  if (familyHistory.diabetes) history.push('diabetes');
  if (familyHistory.heartDisease) history.push('heart_disease');
  if (familyHistory.cancer) history.push('cancer');
  return history;
}

function getGeographicRisks(customerData) {
  return ['urban_area'];
}

function getClimateRisks(customerData) {
  return ['seasonal_flooding', 'drought_risk'];
}

function getNaturalDisasterRisk(customerData) {
  return 'medium';
}

function getEmploymentRisk(customerData) {
  const employment = customerData.financialInfo?.employmentType;
  if (employment === 'employed') return 'low';
  if (employment === 'self_employed') return 'medium';
  return 'high';
}

function getWorkplaceSafety(customerData) {
  const employment = customerData.financialInfo?.employmentType;
  return employment === 'employed' ? 'good' : 'unknown';
}

function getIncomeVariability(customerData) {
  const stability = customerData.financialInfo?.incomeStability;
  if (stability === 'very_stable') return 'low';
  if (stability === 'stable') return 'low';
  if (stability === 'variable') return 'medium';
  return 'high';
}

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Clean up old conversations every hour
setInterval(() => {
  conversationManager.cleanupOldConversations();
}, 60 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`🤖 AI Risk Profiling Chatbot Server running on http://localhost:${PORT}`);
  console.log('💬 Conversational AI chatbot ready for risk profiling!');
  
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
    console.log('⚠️  Warning: OpenAI API key not configured. Using fallback responses.');
    console.log('   Set OPENAI_API_KEY in .env file for full AI functionality.');
  }
});