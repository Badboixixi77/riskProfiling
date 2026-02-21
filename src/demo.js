const CustomerData = require('./models/CustomerData');
const { RiskProfile, HealthRisk, FinancialRisk, EnvironmentalRisk, OccupationalRisk } = require('./models/RiskProfile');
const InsuranceProduct = require('./models/InsuranceProduct');

console.log('🤖 AI Risk Profiling Chatbot Demo\n');
console.log('='.repeat(50));

// Create sample customer data
console.log('\n📋 Creating Customer Profile...');
const customerData = new CustomerData({
  personalInfo: {
    age: 32,
    gender: 'female',
    maritalStatus: 'married',
    familySize: 3,
    education: 'secondary',
    location: {
      country: 'kenya',
      region: 'nairobi',
      city: 'nairobi'
    }
  },
  financialInfo: {
    monthlyIncome: 12000,
    incomeStability: 'stable',
    employmentType: 'employed',
    dependents: 2,
    existingDebts: [
      {
        type: 'personal_loan',
        amount: 30000,
        monthlyPayment: 1500
      }
    ],
    savingsAmount: 18000
  },
  healthInfo: {
    medicalHistory: [
      {
        condition: 'asthma',
        severity: 'mild',
        treatmentStatus: 'managed'
      }
    ],
    lifestyle: {
      smokingStatus: 'never',
      alcoholConsumption: 'light',
      exerciseFrequency: 'moderate'
    },
    familyMedicalHistory: {
      diabetes: true,
      heartDisease: false,
      cancer: false
    }
  },
  preferences: {
    language: 'en',
    communicationStyle: 'casual',
    budgetConstraints: {
      maxMonthlyPremium: 800,
      preferredPaymentFrequency: 'monthly'
    },
    coveragePriorities: ['health', 'life']
  }
});

console.log('✅ Customer created successfully!');
console.log(`   Name: ${customerData.personalInfo.age}-year-old from ${customerData.personalInfo.location.city}`);
console.log(`   Income: $${customerData.financialInfo.monthlyIncome}/month`);
console.log(`   Family: ${customerData.personalInfo.familySize} members`);

// Validate customer data
const validation = customerData.validate();
console.log(`   Validation: ${validation.isValid ? '✅ Valid' : '❌ Invalid'}`);

// Check completeness
const completeness = customerData.checkCompleteness();
console.log(`   Completeness: ${completeness.completionPercentage}%`);

// Create risk profile
console.log('\n🎯 Generating Risk Profile...');
const riskProfile = new RiskProfile({
  customerId: 'customer-demo-001',
  riskDimensions: {
    health: new HealthRisk({
      score: 35,
      factors: ['asthma', 'family_diabetes_history'],
      medicalConditions: ['asthma'],
      lifestyleRisks: [],
      familyHistory: ['diabetes']
    }),
    financial: new FinancialRisk({
      score: 40,
      factors: ['existing_debt'],
      incomeStability: 'stable',
      debtToIncomeRatio: 12.5, // 1500/12000 * 100
      savingsRatio: 150, // 18000/12000 * 100
      employmentRisk: 'low'
    }),
    environmental: new EnvironmentalRisk({
      score: 45,
      factors: ['urban_pollution'],
      geographicRisks: ['urban_area'],
      climateRisks: ['air_pollution'],
      naturalDisasterRisk: 'medium'
    }),
    occupational: new OccupationalRisk({
      score: 25,
      factors: ['office_work'],
      jobCategory: 'office_worker',
      workplaceSafety: 'good',
      incomeVariability: 'low'
    })
  },
  metadata: {
    assessmentMethod: 'automated',
    dataQuality: 85,
    reviewRequired: false
  }
});

// Add some risk factors
riskProfile.addRiskFactor({
  category: 'health',
  description: 'Mild asthma condition',
  severity: 'low',
  impact: 20,
  likelihood: 60
});

riskProfile.addRiskFactor({
  category: 'financial',
  description: 'Existing personal loan',
  severity: 'medium',
  impact: 30,
  likelihood: 100
});

// Add mitigating factors
riskProfile.addMitigatingFactor({
  category: 'health',
  description: 'Regular exercise and healthy lifestyle',
  effectiveness: 'medium',
  impact: 15
});

riskProfile.addMitigatingFactor({
  category: 'financial',
  description: 'Stable employment and good savings',
  effectiveness: 'high',
  impact: 25
});

// Calculate scores
const overallScore = riskProfile.calculateOverallRiskScore();
const confidence = riskProfile.calculateConfidenceLevel();

console.log('✅ Risk profile generated!');
console.log(`   Overall Risk Score: ${overallScore}/100 (${riskProfile.getRiskCategory()})`);
console.log(`   Confidence Level: ${confidence}%`);
console.log(`   Health Risk: ${riskProfile.riskDimensions.health.score}/100`);
console.log(`   Financial Risk: ${riskProfile.riskDimensions.financial.score}/100`);
console.log(`   Environmental Risk: ${riskProfile.riskDimensions.environmental.score}/100`);
console.log(`   Occupational Risk: ${riskProfile.riskDimensions.occupational.score}/100`);

// Get recommendations
const recommendations = riskProfile.getRecommendations();
console.log(`   Recommendations: ${recommendations.length} items`);
recommendations.forEach((rec, index) => {
  console.log(`     ${index + 1}. ${rec}`);
});

// Create insurance products
console.log('\n🏥 Creating Insurance Products...');

const healthInsurance = new InsuranceProduct({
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
      {
        condition: 'age_above',
        factor: 1.3,
        threshold: 40
      },
      {
        condition: 'health_risk_high',
        factor: 1.8
      },
      {
        condition: 'has_medical_condition',
        factor: 1.2,
        condition_value: 'asthma'
      }
    ],
    discounts: [
      {
        condition: 'low_risk',
        type: 'percentage',
        value: 15
      },
      {
        condition: 'family_discount',
        type: 'percentage',
        value: 12
      },
      {
        condition: 'stable_income',
        type: 'percentage',
        value: 8
      }
    ],
    paymentOptions: ['monthly', 'quarterly', 'annually'],
    currency: 'KES'
  },
  eligibility: {
    ageRange: { min: 18, max: 70 },
    incomeRange: { min: 5000, max: 100000 },
    riskScoreRange: { min: 0, max: 75 },
    geographicRestrictions: [],
    occupationRestrictions: ['mining', 'military_combat'],
    healthRequirements: []
  },
  features: {
    claimProcess: 'simplified',
    customerSupport: ['phone', 'email', 'whatsapp'],
    renewalTerms: 'annually',
    waitingPeriod: 30,
    gracePeriod: 30
  }
});

const lifeInsurance = new InsuranceProduct({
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
      {
        condition: 'age_above',
        factor: 1.5,
        threshold: 35
      },
      {
        condition: 'health_risk_high',
        factor: 2.2
      }
    ],
    discounts: [
      {
        condition: 'young_age',
        type: 'percentage',
        value: 20
      },
      {
        condition: 'low_risk',
        type: 'percentage',
        value: 18
      }
    ],
    paymentOptions: ['monthly', 'annually'],
    currency: 'KES'
  },
  eligibility: {
    ageRange: { min: 18, max: 65 },
    incomeRange: { min: 3000, max: 200000 },
    riskScoreRange: { min: 0, max: 80 },
    geographicRestrictions: [],
    occupationRestrictions: ['mining', 'military_combat', 'deep_sea_fishing'],
    healthRequirements: []
  },
  features: {
    claimProcess: 'standard',
    customerSupport: ['phone', 'email'],
    renewalTerms: 'annually',
    waitingPeriod: 0,
    gracePeriod: 31
  }
});

console.log('✅ Insurance products created!');
console.log(`   1. ${healthInsurance.name} (${healthInsurance.category})`);
console.log(`   2. ${lifeInsurance.name} (${lifeInsurance.category})`);

// Test eligibility and recommendations
console.log('\n🔍 Checking Eligibility & Calculating Premiums...');

const products = [healthInsurance, lifeInsurance];

products.forEach((product, index) => {
  console.log(`\n${index + 1}. ${product.name}:`);
  
  // Check eligibility
  const eligibility = product.checkEligibility(customerData, riskProfile);
  console.log(`   Eligibility: ${eligibility.isEligible ? '✅ Eligible' : '❌ Not Eligible'}`);
  
  if (eligibility.isEligible) {
    // Calculate premium
    const premium = product.calculatePremium(customerData, riskProfile);
    console.log(`   Monthly Premium: ${premium.currency} ${premium.monthlyPremium}`);
    console.log(`   Base Premium: ${premium.currency} ${premium.basePremium}`);
    
    if (premium.appliedMultipliers.length > 0) {
      console.log(`   Applied Multipliers: ${premium.appliedMultipliers.length}`);
      premium.appliedMultipliers.forEach(mult => {
        console.log(`     - ${mult.condition} (${mult.factor}x)`);
      });
    }
    
    if (premium.appliedDiscounts.length > 0) {
      console.log(`   Applied Discounts: ${premium.appliedDiscounts.length}`);
      premium.appliedDiscounts.forEach(disc => {
        console.log(`     - ${disc.condition} (${disc.value}% off)`);
      });
    }
    
    // Get suitability score
    const suitability = product.getSuitabilityScore(customerData, riskProfile);
    console.log(`   Suitability Score: ${suitability}/100`);
    
    // Generate explanation
    const explanation = product.generateExplanation(customerData, riskProfile);
    console.log(`   Recommendation: ${explanation}`);
  } else {
    console.log(`   Reasons for ineligibility:`);
    eligibility.eligibilityChecks
      .filter(check => !check.passed)
      .forEach(check => {
        console.log(`     - ${check.reason}`);
      });
  }
});

// Summary
console.log('\n📊 Summary:');
console.log(`Customer Risk Level: ${riskProfile.getRiskCategory().toUpperCase()}`);
console.log(`Eligible Products: ${products.filter(p => p.checkEligibility(customerData, riskProfile).isEligible).length}/${products.length}`);

const eligibleProducts = products.filter(p => p.checkEligibility(customerData, riskProfile).isEligible);
if (eligibleProducts.length > 0) {
  const totalPremium = eligibleProducts.reduce((sum, product) => {
    return sum + product.calculatePremium(customerData, riskProfile).monthlyPremium;
  }, 0);
  
  const incomePercentage = (totalPremium / customerData.financialInfo.monthlyIncome * 100).toFixed(1);
  console.log(`Total Monthly Premium: KES ${totalPremium} (${incomePercentage}% of income)`);
  console.log(`Within Budget: ${totalPremium <= customerData.preferences.budgetConstraints.maxMonthlyPremium ? '✅ Yes' : '❌ No'}`);
}

console.log('\n' + '='.repeat(50));
console.log('🎉 Demo completed successfully!');
console.log('The AI Risk Profiling Chatbot models are working correctly.');