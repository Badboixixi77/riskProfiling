const InsuranceProduct = require('../InsuranceProduct');

describe('InsuranceProduct', () => {
  let validProductData;
  let sampleCustomerData;
  let sampleRiskProfile;

  beforeEach(() => {
    validProductData = {
      name: 'Basic Health Insurance',
      category: 'health',
      description: 'Affordable health coverage for low-income families',
      provider: 'MicroInsure Ltd',
      coverage: {
        coverageAmount: 50000,
        deductible: 1000,
        coverageTypes: ['hospitalization', 'outpatient'],
        exclusions: ['cosmetic_surgery', 'experimental_treatments'],
        benefits: ['emergency_care', 'preventive_care']
      },
      pricing: {
        basePremium: 150,
        riskMultipliers: [
          {
            condition: 'age_above',
            factor: 1.5,
            threshold: 50
          },
          {
            condition: 'health_risk_high',
            factor: 2.0
          }
        ],
        discounts: [
          {
            condition: 'low_risk',
            type: 'percentage',
            value: 20
          },
          {
            condition: 'family_discount',
            type: 'percentage',
            value: 10
          }
        ],
        paymentOptions: ['monthly', 'quarterly'],
        currency: 'USD'
      },
      eligibility: {
        ageRange: { min: 18, max: 65 },
        incomeRange: { min: 1000, max: 50000 },
        riskScoreRange: { min: 0, max: 80 },
        geographicRestrictions: [],
        occupationRestrictions: ['military'],
        healthRequirements: []
      },
      features: {
        claimProcess: 'simplified',
        customerSupport: ['phone', 'email'],
        renewalTerms: 'annually',
        waitingPeriod: 30,
        gracePeriod: 30
      }
    };

    sampleCustomerData = {
      personalInfo: {
        age: 35,
        familySize: 4,
        location: {
          country: 'kenya',
          region: 'nairobi'
        }
      },
      financialInfo: {
        monthlyIncome: 15000,
        incomeStability: 'stable',
        employmentType: 'employed'
      },
      preferences: {
        coveragePriorities: ['health', 'life'],
        budgetConstraints: {
          maxMonthlyPremium: 200
        }
      }
    };

    sampleRiskProfile = {
      overallRiskScore: 45,
      riskDimensions: {
        health: { score: 40, medicalConditions: [] },
        financial: { score: 30 },
        environmental: { score: 50 },
        occupational: { score: 25 }
      },
      getRiskCategory: () => 'medium'
    };
  });

  describe('constructor', () => {
    test('should create InsuranceProduct with provided data', () => {
      const product = new InsuranceProduct(validProductData);
      
      expect(product.name).toBe('Basic Health Insurance');
      expect(product.category).toBe('health');
      expect(product.coverage.coverageAmount).toBe(50000);
      expect(product.pricing.basePremium).toBe(150);
      expect(product.productId).toBeDefined();
    });

    test('should create InsuranceProduct with default values when no data provided', () => {
      const product = new InsuranceProduct();
      
      expect(product.name).toBe('');
      expect(product.category).toBe('general');
      expect(product.coverage.coverageAmount).toBe(0);
      expect(product.pricing.basePremium).toBe(0);
      expect(product.metadata.isActive).toBe(true);
    });
  });

  describe('validate', () => {
    test('should validate correct product data', () => {
      const product = new InsuranceProduct(validProductData);
      const result = product.validate();
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should return validation errors for invalid data', () => {
      const invalidData = {
        name: '', // Required field empty
        category: 'invalid_category', // Invalid category
        coverage: {
          coverageAmount: -1000 // Negative amount
        },
        pricing: {
          basePremium: -50 // Negative premium
        }
      };
      
      const product = new InsuranceProduct(invalidData);
      const result = product.validate();
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('checkEligibility', () => {
    test('should return eligible for qualifying customer', () => {
      const product = new InsuranceProduct(validProductData);
      const result = product.checkEligibility(sampleCustomerData, sampleRiskProfile);
      
      expect(result.isEligible).toBe(true);
      expect(result.eligibilityScore).toBe(1);
      expect(result.eligibilityChecks.every(check => check.passed)).toBe(true);
    });

    test('should return ineligible for age outside range', () => {
      const product = new InsuranceProduct(validProductData);
      const youngCustomer = {
        ...sampleCustomerData,
        personalInfo: { ...sampleCustomerData.personalInfo, age: 16 }
      };
      
      const result = product.checkEligibility(youngCustomer, sampleRiskProfile);
      
      expect(result.isEligible).toBe(false);
      expect(result.eligibilityChecks.some(check => check.check === 'age' && !check.passed)).toBe(true);
    });

    test('should return ineligible for income outside range', () => {
      const product = new InsuranceProduct(validProductData);
      const lowIncomeCustomer = {
        ...sampleCustomerData,
        financialInfo: { ...sampleCustomerData.financialInfo, monthlyIncome: 500 }
      };
      
      const result = product.checkEligibility(lowIncomeCustomer, sampleRiskProfile);
      
      expect(result.isEligible).toBe(false);
      expect(result.eligibilityChecks.some(check => check.check === 'income' && !check.passed)).toBe(true);
    });

    test('should return ineligible for high risk score', () => {
      const product = new InsuranceProduct(validProductData);
      const highRiskProfile = { ...sampleRiskProfile, overallRiskScore: 90 };
      
      const result = product.checkEligibility(sampleCustomerData, highRiskProfile);
      
      expect(result.isEligible).toBe(false);
      expect(result.eligibilityChecks.some(check => check.check === 'riskScore' && !check.passed)).toBe(true);
    });

    test('should return ineligible for restricted occupation', () => {
      const product = new InsuranceProduct(validProductData);
      const militaryCustomer = {
        ...sampleCustomerData,
        financialInfo: { ...sampleCustomerData.financialInfo, employmentType: 'military' }
      };
      
      const result = product.checkEligibility(militaryCustomer, sampleRiskProfile);
      
      expect(result.isEligible).toBe(false);
      expect(result.eligibilityChecks.some(check => check.check === 'occupation' && !check.passed)).toBe(true);
    });
  });

  describe('calculatePremium', () => {
    test('should calculate base premium for standard customer', () => {
      const product = new InsuranceProduct(validProductData);
      const result = product.calculatePremium(sampleCustomerData, sampleRiskProfile);
      
      expect(result.monthlyPremium).toBeGreaterThan(0);
      expect(result.basePremium).toBe(150);
      expect(result.currency).toBe('USD');
    });

    test('should apply age multiplier for older customers', () => {
      const product = new InsuranceProduct(validProductData);
      const olderCustomer = {
        ...sampleCustomerData,
        personalInfo: { ...sampleCustomerData.personalInfo, age: 55 }
      };
      
      const result = product.calculatePremium(olderCustomer, sampleRiskProfile);
      
      expect(result.monthlyPremium).toBeGreaterThan(150);
      expect(result.appliedMultipliers.length).toBeGreaterThan(0);
    });

    test('should apply low risk discount', () => {
      const product = new InsuranceProduct(validProductData);
      const lowRiskProfile = { ...sampleRiskProfile, overallRiskScore: 25 };
      
      const result = product.calculatePremium(sampleCustomerData, lowRiskProfile);
      
      expect(result.monthlyPremium).toBeLessThan(150);
      expect(result.appliedDiscounts.length).toBeGreaterThan(0);
    });

    test('should apply family discount for large families', () => {
      const product = new InsuranceProduct(validProductData);
      const largeFamily = {
        ...sampleCustomerData,
        personalInfo: { ...sampleCustomerData.personalInfo, familySize: 5 }
      };
      
      const result = product.calculatePremium(largeFamily, sampleRiskProfile);
      
      expect(result.appliedDiscounts.some(discount => discount.condition === 'family_discount')).toBe(true);
    });

    test('should not go below minimum premium', () => {
      const product = new InsuranceProduct({
        ...validProductData,
        pricing: {
          ...validProductData.pricing,
          discounts: [
            {
              condition: 'low_risk',
              type: 'percentage',
              value: 95 // Very high discount
            }
          ]
        }
      });
      
      const lowRiskProfile = { ...sampleRiskProfile, overallRiskScore: 25 };
      const result = product.calculatePremium(sampleCustomerData, lowRiskProfile);
      
      expect(result.monthlyPremium).toBeGreaterThanOrEqual(15); // 10% of base premium
    });
  });

  describe('getSuitabilityScore', () => {
    test('should return 0 for ineligible customer', () => {
      const product = new InsuranceProduct(validProductData);
      const ineligibleCustomer = {
        ...sampleCustomerData,
        personalInfo: { ...sampleCustomerData.personalInfo, age: 16 }
      };
      
      const score = product.getSuitabilityScore(ineligibleCustomer, sampleRiskProfile);
      expect(score).toBe(0);
    });

    test('should return positive score for eligible customer', () => {
      const product = new InsuranceProduct(validProductData);
      const score = product.getSuitabilityScore(sampleCustomerData, sampleRiskProfile);
      
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    test('should give higher score for matching coverage priorities', () => {
      const product = new InsuranceProduct(validProductData);
      const matchingCustomer = {
        ...sampleCustomerData,
        preferences: {
          ...sampleCustomerData.preferences,
          coveragePriorities: ['health'] // Matches product category
        }
      };
      
      const nonMatchingCustomer = {
        ...sampleCustomerData,
        preferences: {
          ...sampleCustomerData.preferences,
          coveragePriorities: ['property'] // Doesn't match
        }
      };
      
      const matchingScore = product.getSuitabilityScore(matchingCustomer, sampleRiskProfile);
      const nonMatchingScore = product.getSuitabilityScore(nonMatchingCustomer, sampleRiskProfile);
      
      expect(matchingScore).toBeGreaterThan(nonMatchingScore);
    });
  });

  describe('getAffordabilityScore', () => {
    test('should return high score for affordable premium', () => {
      const product = new InsuranceProduct({
        ...validProductData,
        pricing: { ...validProductData.pricing, basePremium: 50 } // Very low premium
      });
      
      const score = product.getAffordabilityScore(sampleCustomerData, sampleRiskProfile);
      expect(score).toBeGreaterThan(0.8);
    });

    test('should return low score for expensive premium', () => {
      const product = new InsuranceProduct({
        ...validProductData,
        pricing: { ...validProductData.pricing, basePremium: 5000 } // Very high premium
      });
      
      const score = product.getAffordabilityScore(sampleCustomerData, sampleRiskProfile);
      expect(score).toBeLessThan(0.5);
    });

    test('should return very low score when over budget', () => {
      const product = new InsuranceProduct({
        ...validProductData,
        pricing: { ...validProductData.pricing, basePremium: 300 } // Over budget
      });
      
      const score = product.getAffordabilityScore(sampleCustomerData, sampleRiskProfile);
      expect(score).toBe(0.1);
    });
  });

  describe('generateExplanation', () => {
    test('should generate explanation for recommended product', () => {
      const product = new InsuranceProduct(validProductData);
      const explanation = product.generateExplanation(sampleCustomerData, sampleRiskProfile);
      
      expect(explanation).toContain('health insurance');
      expect(explanation).toContain('coverage priorities');
      expect(explanation).toContain('risk profile');
      expect(explanation).toContain('monthly premium');
    });

    test('should mention simplified claims process', () => {
      const product = new InsuranceProduct(validProductData);
      const explanation = product.generateExplanation(sampleCustomerData, sampleRiskProfile);
      
      expect(explanation).toContain('simplified claims process');
    });

    test('should include affordability information', () => {
      const product = new InsuranceProduct(validProductData);
      const explanation = product.generateExplanation(sampleCustomerData, sampleRiskProfile);
      
      expect(explanation).toMatch(/\d+\.\d+% of your monthly income/);
    });
  });

  describe('shouldApplyMultiplier', () => {
    test('should apply age_above multiplier correctly', () => {
      const product = new InsuranceProduct(validProductData);
      const multiplier = { condition: 'age_above', threshold: 50 };
      
      const olderCustomer = { personalInfo: { age: 55 } };
      const youngerCustomer = { personalInfo: { age: 45 } };
      
      expect(product.shouldApplyMultiplier(multiplier, olderCustomer, sampleRiskProfile)).toBe(true);
      expect(product.shouldApplyMultiplier(multiplier, youngerCustomer, sampleRiskProfile)).toBe(false);
    });

    test('should apply health_risk_high multiplier correctly', () => {
      const product = new InsuranceProduct(validProductData);
      const multiplier = { condition: 'health_risk_high' };
      
      const highHealthRisk = {
        riskDimensions: { health: { score: 80 } }
      };
      const lowHealthRisk = {
        riskDimensions: { health: { score: 30 } }
      };
      
      expect(product.shouldApplyMultiplier(multiplier, sampleCustomerData, highHealthRisk)).toBe(true);
      expect(product.shouldApplyMultiplier(multiplier, sampleCustomerData, lowHealthRisk)).toBe(false);
    });
  });

  describe('shouldApplyDiscount', () => {
    test('should apply low_risk discount correctly', () => {
      const product = new InsuranceProduct(validProductData);
      const discount = { condition: 'low_risk' };
      
      const lowRiskProfile = { overallRiskScore: 25 };
      const highRiskProfile = { overallRiskScore: 75 };
      
      expect(product.shouldApplyDiscount(discount, sampleCustomerData, lowRiskProfile)).toBe(true);
      expect(product.shouldApplyDiscount(discount, sampleCustomerData, highRiskProfile)).toBe(false);
    });

    test('should apply family_discount correctly', () => {
      const product = new InsuranceProduct(validProductData);
      const discount = { condition: 'family_discount' };
      
      const largeFamily = { personalInfo: { familySize: 5 } };
      const smallFamily = { personalInfo: { familySize: 2 } };
      
      expect(product.shouldApplyDiscount(discount, largeFamily, sampleRiskProfile)).toBe(true);
      expect(product.shouldApplyDiscount(discount, smallFamily, sampleRiskProfile)).toBe(false);
    });
  });

  describe('toJSON', () => {
    test('should convert to plain object', () => {
      const product = new InsuranceProduct(validProductData);
      const json = product.toJSON();
      
      expect(json).toHaveProperty('productId');
      expect(json).toHaveProperty('name');
      expect(json).toHaveProperty('category');
      expect(json).toHaveProperty('coverage');
      expect(json).toHaveProperty('pricing');
      expect(json).toHaveProperty('eligibility');
      expect(json).toHaveProperty('features');
      expect(json).toHaveProperty('metadata');
    });
  });
});