const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');

/**
 * Insurance Product Model
 * Represents microinsurance products available for recommendation
 */
class InsuranceProduct {
  constructor(data = {}) {
    this.productId = data.productId || uuidv4();
    this.name = data.name || '';
    this.category = data.category || 'general';
    this.description = data.description || '';
    this.provider = data.provider || '';
    
    this.coverage = {
      coverageAmount: data.coverage?.coverageAmount || 0,
      deductible: data.coverage?.deductible || 0,
      coverageTypes: data.coverage?.coverageTypes || [],
      exclusions: data.coverage?.exclusions || [],
      benefits: data.coverage?.benefits || [],
      ...data.coverage
    };
    
    this.pricing = {
      basePremium: data.pricing?.basePremium || 0,
      riskMultipliers: data.pricing?.riskMultipliers || [],
      discounts: data.pricing?.discounts || [],
      paymentOptions: data.pricing?.paymentOptions || ['monthly'],
      currency: data.pricing?.currency || 'USD',
      ...data.pricing
    };
    
    this.eligibility = {
      ageRange: data.eligibility?.ageRange || { min: 18, max: 65 },
      incomeRange: data.eligibility?.incomeRange || { min: 0, max: Infinity },
      riskScoreRange: data.eligibility?.riskScoreRange || { min: 0, max: 100 },
      geographicRestrictions: data.eligibility?.geographicRestrictions || [],
      occupationRestrictions: data.eligibility?.occupationRestrictions || [],
      healthRequirements: data.eligibility?.healthRequirements || [],
      ...data.eligibility
    };
    
    this.features = {
      claimProcess: data.features?.claimProcess || 'standard',
      customerSupport: data.features?.customerSupport || [],
      renewalTerms: data.features?.renewalTerms || 'annual',
      waitingPeriod: data.features?.waitingPeriod || 0,
      gracePeriod: data.features?.gracePeriod || 30,
      ...data.features
    };
    
    this.metadata = {
      isActive: data.metadata?.isActive !== undefined ? data.metadata.isActive : true,
      createdAt: data.metadata?.createdAt || new Date(),
      updatedAt: data.metadata?.updatedAt || new Date(),
      version: data.metadata?.version || '1.0.0',
      ...data.metadata
    };
  }

  /**
   * Validates insurance product data
   * @returns {Object} Validation result
   */
  validate() {
    const { error, value } = InsuranceProduct.schema.validate(this, { 
      abortEarly: false,
      allowUnknown: true 
    });
    
    return {
      isValid: !error,
      errors: error ? error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context.value
      })) : [],
      sanitizedData: value
    };
  }

  /**
   * Checks if customer is eligible for this product
   * @param {Object} customerData - Customer data to check against
   * @param {Object} riskProfile - Customer's risk profile
   * @returns {Object} Eligibility result
   */
  checkEligibility(customerData, riskProfile) {
    const eligibilityChecks = [];
    let isEligible = true;
    
    // Age eligibility
    const age = customerData.personalInfo?.age;
    if (age && (age < this.eligibility.ageRange.min || age > this.eligibility.ageRange.max)) {
      isEligible = false;
      eligibilityChecks.push({
        check: 'age',
        passed: false,
        reason: `Age ${age} is outside allowed range ${this.eligibility.ageRange.min}-${this.eligibility.ageRange.max}`
      });
    } else {
      eligibilityChecks.push({ check: 'age', passed: true });
    }
    
    // Income eligibility
    const income = customerData.financialInfo?.monthlyIncome;
    if (income && (income < this.eligibility.incomeRange.min || income > this.eligibility.incomeRange.max)) {
      isEligible = false;
      eligibilityChecks.push({
        check: 'income',
        passed: false,
        reason: `Income ${income} is outside allowed range ${this.eligibility.incomeRange.min}-${this.eligibility.incomeRange.max}`
      });
    } else {
      eligibilityChecks.push({ check: 'income', passed: true });
    }
    
    // Risk score eligibility
    const riskScore = riskProfile?.overallRiskScore;
    if (riskScore && (riskScore < this.eligibility.riskScoreRange.min || riskScore > this.eligibility.riskScoreRange.max)) {
      isEligible = false;
      eligibilityChecks.push({
        check: 'riskScore',
        passed: false,
        reason: `Risk score ${riskScore} is outside allowed range ${this.eligibility.riskScoreRange.min}-${this.eligibility.riskScoreRange.max}`
      });
    } else {
      eligibilityChecks.push({ check: 'riskScore', passed: true });
    }
    
    // Geographic restrictions
    const location = customerData.personalInfo?.location;
    if (location && this.eligibility.geographicRestrictions.length > 0) {
      const isRestricted = this.eligibility.geographicRestrictions.some(restriction => 
        location.country?.toLowerCase().includes(restriction.toLowerCase()) ||
        location.region?.toLowerCase().includes(restriction.toLowerCase())
      );
      
      if (isRestricted) {
        isEligible = false;
        eligibilityChecks.push({
          check: 'geography',
          passed: false,
          reason: 'Location is in restricted area'
        });
      } else {
        eligibilityChecks.push({ check: 'geography', passed: true });
      }
    }
    
    // Occupation restrictions
    const employment = customerData.financialInfo?.employmentType;
    if (employment && this.eligibility.occupationRestrictions.length > 0) {
      const isRestricted = this.eligibility.occupationRestrictions.includes(employment);
      
      if (isRestricted) {
        isEligible = false;
        eligibilityChecks.push({
          check: 'occupation',
          passed: false,
          reason: `Employment type ${employment} is restricted`
        });
      } else {
        eligibilityChecks.push({ check: 'occupation', passed: true });
      }
    }
    
    return {
      isEligible,
      eligibilityChecks,
      eligibilityScore: eligibilityChecks.filter(check => check.passed).length / eligibilityChecks.length
    };
  }

  /**
   * Calculates premium for a specific customer
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Customer's risk profile
   * @returns {Object} Premium calculation result
   */
  calculatePremium(customerData, riskProfile) {
    let premium = this.pricing.basePremium;
    const appliedMultipliers = [];
    const appliedDiscounts = [];
    
    // Apply risk multipliers
    this.pricing.riskMultipliers.forEach(multiplier => {
      if (this.shouldApplyMultiplier(multiplier, customerData, riskProfile)) {
        premium *= multiplier.factor;
        appliedMultipliers.push(multiplier);
      }
    });
    
    // Apply discounts
    this.pricing.discounts.forEach(discount => {
      if (this.shouldApplyDiscount(discount, customerData, riskProfile)) {
        if (discount.type === 'percentage') {
          premium *= (1 - discount.value / 100);
        } else if (discount.type === 'fixed') {
          premium -= discount.value;
        }
        appliedDiscounts.push(discount);
      }
    });
    
    // Ensure premium doesn't go below minimum
    premium = Math.max(premium, this.pricing.basePremium * 0.1);
    
    return {
      monthlyPremium: Math.round(premium * 100) / 100,
      basePremium: this.pricing.basePremium,
      appliedMultipliers,
      appliedDiscounts,
      currency: this.pricing.currency
    };
  }

  /**
   * Checks if a risk multiplier should be applied
   * @param {Object} multiplier - Risk multiplier configuration
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Risk profile
   * @returns {boolean} Whether to apply multiplier
   */
  shouldApplyMultiplier(multiplier, customerData, riskProfile) {
    switch (multiplier.condition) {
      case 'age_above':
        return customerData.personalInfo?.age > multiplier.threshold;
      case 'age_below':
        return customerData.personalInfo?.age < multiplier.threshold;
      case 'risk_score_above':
        return riskProfile?.overallRiskScore > multiplier.threshold;
      case 'health_risk_high':
        return riskProfile?.riskDimensions?.health?.score > 70;
      case 'financial_risk_high':
        return riskProfile?.riskDimensions?.financial?.score > 70;
      case 'has_medical_condition':
        return riskProfile?.riskDimensions?.health?.medicalConditions?.includes(multiplier.condition_value);
      default:
        return false;
    }
  }

  /**
   * Checks if a discount should be applied
   * @param {Object} discount - Discount configuration
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Risk profile
   * @returns {boolean} Whether to apply discount
   */
  shouldApplyDiscount(discount, customerData, riskProfile) {
    switch (discount.condition) {
      case 'low_risk':
        return riskProfile?.overallRiskScore < 30;
      case 'young_age':
        return customerData.personalInfo?.age < 30;
      case 'stable_income':
        return customerData.financialInfo?.incomeStability === 'very_stable';
      case 'family_discount':
        return customerData.personalInfo?.familySize > 3;
      case 'no_claims_history':
        return !customerData.claimsHistory || customerData.claimsHistory.length === 0;
      default:
        return false;
    }
  }

  /**
   * Gets suitability score for a customer
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Customer's risk profile
   * @returns {number} Suitability score (0-100)
   */
  getSuitabilityScore(customerData, riskProfile) {
    const eligibility = this.checkEligibility(customerData, riskProfile);
    
    if (!eligibility.isEligible) {
      return 0;
    }
    
    let score = eligibility.eligibilityScore * 40; // Base score from eligibility
    
    // Add score based on coverage match
    const coverageMatch = this.getCoverageMatchScore(customerData, riskProfile);
    score += coverageMatch * 30;
    
    // Add score based on affordability
    const affordability = this.getAffordabilityScore(customerData, riskProfile);
    score += affordability * 30;
    
    return Math.min(100, Math.round(score));
  }

  /**
   * Gets coverage match score
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Risk profile
   * @returns {number} Coverage match score (0-1)
   */
  getCoverageMatchScore(customerData, riskProfile) {
    const priorities = customerData.preferences?.coveragePriorities || [];
    
    if (priorities.length === 0) {
      return 0.5; // Neutral score if no preferences
    }
    
    const categoryMatch = priorities.includes(this.category) ? 1 : 0;
    const riskMatch = this.matchesRiskProfile(riskProfile);
    
    return (categoryMatch + riskMatch) / 2;
  }

  /**
   * Checks if product matches risk profile
   * @param {Object} riskProfile - Risk profile
   * @returns {number} Risk match score (0-1)
   */
  matchesRiskProfile(riskProfile) {
    if (!riskProfile) return 0.5;
    
    const riskCategory = riskProfile.getRiskCategory ? riskProfile.getRiskCategory() : 'medium';
    
    // Match product category to risk level
    switch (this.category) {
      case 'health':
        return riskProfile.riskDimensions?.health?.score > 40 ? 1 : 0.3;
      case 'life':
        return riskProfile.overallRiskScore > 30 ? 1 : 0.5;
      case 'property':
        return riskProfile.riskDimensions?.environmental?.score > 30 ? 1 : 0.4;
      case 'disability':
        return riskProfile.riskDimensions?.occupational?.score > 40 ? 1 : 0.3;
      default:
        return 0.5;
    }
  }

  /**
   * Gets affordability score
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Risk profile
   * @returns {number} Affordability score (0-1)
   */
  getAffordabilityScore(customerData, riskProfile) {
    const income = customerData.financialInfo?.monthlyIncome;
    const maxBudget = customerData.preferences?.budgetConstraints?.maxMonthlyPremium;
    
    if (!income) return 0.5;
    
    const premium = this.calculatePremium(customerData, riskProfile).monthlyPremium;
    const incomeRatio = premium / income;
    
    // Check against budget constraint
    if (maxBudget && premium > maxBudget) {
      return 0.1; // Very low score if over budget
    }
    
    // Score based on income ratio (lower is better)
    if (incomeRatio < 0.05) return 1.0;      // Less than 5% of income
    if (incomeRatio < 0.10) return 0.8;      // Less than 10% of income
    if (incomeRatio < 0.15) return 0.6;      // Less than 15% of income
    if (incomeRatio < 0.20) return 0.4;      // Less than 20% of income
    return 0.2;                              // More than 20% of income
  }

  /**
   * Generates explanation for why this product is recommended
   * @param {Object} customerData - Customer data
   * @param {Object} riskProfile - Risk profile
   * @returns {string} Explanation text
   */
  generateExplanation(customerData, riskProfile) {
    const explanations = [];
    const suitabilityScore = this.getSuitabilityScore(customerData, riskProfile);
    const premium = this.calculatePremium(customerData, riskProfile);
    
    // Coverage explanation
    const priorities = customerData.preferences?.coveragePriorities || [];
    if (priorities.includes(this.category)) {
      explanations.push(`This ${this.category} insurance matches your stated coverage priorities.`);
    }
    
    // Risk-based explanation
    if (riskProfile) {
      const riskCategory = riskProfile.getRiskCategory ? riskProfile.getRiskCategory() : 'medium';
      explanations.push(`Given your ${riskCategory} risk profile, this product provides appropriate coverage.`);
    }
    
    // Affordability explanation
    const income = customerData.financialInfo?.monthlyIncome;
    if (income) {
      const incomeRatio = (premium.monthlyPremium / income) * 100;
      explanations.push(`The monthly premium of ${premium.currency} ${premium.monthlyPremium} represents ${incomeRatio.toFixed(1)}% of your monthly income.`);
    }
    
    // Features explanation
    if (this.features.claimProcess === 'simplified') {
      explanations.push('This product features a simplified claims process for faster payouts.');
    }
    
    return explanations.join(' ');
  }

  /**
   * Converts to plain object for storage/transmission
   * @returns {Object} Plain object representation
   */
  toJSON() {
    return {
      productId: this.productId,
      name: this.name,
      category: this.category,
      description: this.description,
      provider: this.provider,
      coverage: this.coverage,
      pricing: this.pricing,
      eligibility: this.eligibility,
      features: this.features,
      metadata: this.metadata
    };
  }
}

// Validation schema
InsuranceProduct.schema = Joi.object({
  productId: Joi.string().required(),
  name: Joi.string().required(),
  category: Joi.string().valid('health', 'life', 'property', 'disability', 'crop', 'general').required(),
  description: Joi.string(),
  provider: Joi.string(),
  
  coverage: Joi.object({
    coverageAmount: Joi.number().min(0).required(),
    deductible: Joi.number().min(0),
    coverageTypes: Joi.array().items(Joi.string()),
    exclusions: Joi.array().items(Joi.string()),
    benefits: Joi.array().items(Joi.string())
  }).required(),
  
  pricing: Joi.object({
    basePremium: Joi.number().min(0).required(),
    riskMultipliers: Joi.array().items(
      Joi.object({
        condition: Joi.string().required(),
        factor: Joi.number().min(0.1).max(10),
        threshold: Joi.number(),
        condition_value: Joi.string()
      })
    ),
    discounts: Joi.array().items(
      Joi.object({
        condition: Joi.string().required(),
        type: Joi.string().valid('percentage', 'fixed').required(),
        value: Joi.number().min(0).required()
      })
    ),
    paymentOptions: Joi.array().items(Joi.string().valid('monthly', 'quarterly', 'annually')),
    currency: Joi.string().default('USD')
  }).required(),
  
  eligibility: Joi.object({
    ageRange: Joi.object({
      min: Joi.number().min(0).max(100),
      max: Joi.number().min(0).max(100)
    }),
    incomeRange: Joi.object({
      min: Joi.number().min(0),
      max: Joi.number().min(0)
    }),
    riskScoreRange: Joi.object({
      min: Joi.number().min(0).max(100),
      max: Joi.number().min(0).max(100)
    }),
    geographicRestrictions: Joi.array().items(Joi.string()),
    occupationRestrictions: Joi.array().items(Joi.string()),
    healthRequirements: Joi.array().items(Joi.string())
  }),
  
  features: Joi.object({
    claimProcess: Joi.string().valid('standard', 'simplified', 'digital'),
    customerSupport: Joi.array().items(Joi.string()),
    renewalTerms: Joi.string().valid('monthly', 'quarterly', 'annually'),
    waitingPeriod: Joi.number().min(0),
    gracePeriod: Joi.number().min(0)
  }),
  
  metadata: Joi.object({
    isActive: Joi.boolean(),
    createdAt: Joi.date(),
    updatedAt: Joi.date(),
    version: Joi.string()
  })
});

module.exports = InsuranceProduct;