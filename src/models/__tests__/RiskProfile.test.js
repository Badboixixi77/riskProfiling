const { RiskProfile, HealthRisk, FinancialRisk, EnvironmentalRisk, OccupationalRisk, RiskFactor, MitigatingFactor } = require('../RiskProfile');

describe('RiskProfile', () => {
  let validRiskProfileData;

  beforeEach(() => {
    validRiskProfileData = {
      customerId: 'customer-123',
      overallRiskScore: 45,
      confidenceLevel: 85,
      riskDimensions: {
        health: {
          score: 40,
          factors: ['hypertension', 'smoking'],
          medicalConditions: ['hypertension'],
          lifestyleRisks: ['smoking'],
          familyHistory: ['diabetes']
        },
        financial: {
          score: 50,
          factors: ['variable_income'],
          incomeStability: 'variable',
          debtToIncomeRatio: 30,
          savingsRatio: 10,
          employmentRisk: 'medium'
        },
        environmental: {
          score: 60,
          factors: ['flood_risk'],
          geographicRisks: ['coastal_area'],
          climateRisks: ['flooding'],
          naturalDisasterRisk: 'high'
        },
        occupational: {
          score: 30,
          factors: ['office_work'],
          jobCategory: 'office_worker',
          workplaceSafety: 'good',
          incomeVariability: 'low'
        }
      },
      riskFactors: [
        {
          category: 'health',
          description: 'History of hypertension',
          severity: 'medium',
          impact: 40,
          likelihood: 80
        }
      ],
      mitigatingFactors: [
        {
          category: 'health',
          description: 'Regular medical checkups',
          effectiveness: 'medium',
          impact: 20
        }
      ],
      metadata: {
        assessmentMethod: 'automated',
        dataQuality: 85,
        reviewRequired: false
      }
    };
  });

  describe('constructor', () => {
    test('should create RiskProfile with provided data', () => {
      const profile = new RiskProfile(validRiskProfileData);
      
      expect(profile.customerId).toBe('customer-123');
      expect(profile.overallRiskScore).toBe(45);
      expect(profile.confidenceLevel).toBe(85);
      expect(profile.assessmentId).toBeDefined();
      expect(profile.createdAt).toBeInstanceOf(Date);
      expect(profile.validUntil).toBeInstanceOf(Date);
    });

    test('should create RiskProfile with default values when no data provided', () => {
      const profile = new RiskProfile();
      
      expect(profile.customerId).toBeNull();
      expect(profile.overallRiskScore).toBe(0);
      expect(profile.confidenceLevel).toBe(0);
      expect(profile.riskDimensions.health).toBeInstanceOf(HealthRisk);
      expect(profile.riskDimensions.financial).toBeInstanceOf(FinancialRisk);
      expect(profile.riskDimensions.environmental).toBeInstanceOf(EnvironmentalRisk);
      expect(profile.riskDimensions.occupational).toBeInstanceOf(OccupationalRisk);
    });
  });

  describe('validate', () => {
    test('should validate correct risk profile data', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const result = profile.validate();
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should return validation errors for invalid data', () => {
      const invalidData = {
        customerId: 'customer-123',
        overallRiskScore: 150, // Invalid score > 100
        confidenceLevel: -10 // Invalid negative confidence
      };
      
      const profile = new RiskProfile(invalidData);
      const result = profile.validate();
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('calculateOverallRiskScore', () => {
    test('should calculate weighted overall risk score', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const calculatedScore = profile.calculateOverallRiskScore();
      
      // Expected: (40*0.3) + (50*0.25) + (60*0.25) + (30*0.2) = 12 + 12.5 + 15 + 6 = 45.5 -> 46
      expect(calculatedScore).toBe(46);
      expect(profile.overallRiskScore).toBe(46);
    });

    test('should handle zero scores', () => {
      const profile = new RiskProfile({
        customerId: 'customer-123',
        riskDimensions: {
          health: { score: 0 },
          financial: { score: 0 },
          environmental: { score: 0 },
          occupational: { score: 0 }
        }
      });
      
      const calculatedScore = profile.calculateOverallRiskScore();
      expect(calculatedScore).toBe(0);
    });
  });

  describe('calculateConfidenceLevel', () => {
    test('should calculate confidence level based on data quality and completeness', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const confidence = profile.calculateConfidenceLevel();
      
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(100);
      expect(profile.confidenceLevel).toBe(confidence);
    });

    test('should boost confidence with sufficient risk factors', () => {
      const profileWithManyFactors = new RiskProfile({
        ...validRiskProfileData,
        riskFactors: [
          { description: 'Factor 1' },
          { description: 'Factor 2' },
          { description: 'Factor 3' },
          { description: 'Factor 4' },
          { description: 'Factor 5' }
        ],
        metadata: { dataQuality: 80 }
      });
      
      const profileWithFewFactors = new RiskProfile({
        ...validRiskProfileData,
        riskFactors: [
          { description: 'Factor 1' }
        ],
        metadata: { dataQuality: 80 }
      });
      
      const confidenceMany = profileWithManyFactors.calculateConfidenceLevel();
      const confidenceFew = profileWithFewFactors.calculateConfidenceLevel();
      
      expect(confidenceMany).toBeGreaterThan(confidenceFew);
    });
  });

  describe('getCompletenessScore', () => {
    test('should calculate completeness based on risk dimensions with scores', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const completeness = profile.getCompletenessScore();
      
      expect(completeness).toBe(100); // All dimensions have scores > 0
    });

    test('should handle incomplete dimensions', () => {
      const incompleteData = {
        ...validRiskProfileData,
        riskDimensions: {
          health: { score: 40 },
          financial: { score: 0 },
          environmental: { score: 0 },
          occupational: { score: 0 }
        }
      };
      
      const profile = new RiskProfile(incompleteData);
      const completeness = profile.getCompletenessScore();
      
      expect(completeness).toBe(25); // Only 1 out of 4 dimensions complete
    });
  });

  describe('addRiskFactor', () => {
    test('should add risk factor to profile', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const initialCount = profile.riskFactors.length;
      
      profile.addRiskFactor({
        category: 'financial',
        description: 'High debt levels',
        severity: 'high',
        impact: 60,
        likelihood: 70
      });
      
      expect(profile.riskFactors).toHaveLength(initialCount + 1);
      expect(profile.riskFactors[profile.riskFactors.length - 1].description).toBe('High debt levels');
    });
  });

  describe('addMitigatingFactor', () => {
    test('should add mitigating factor to profile', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const initialCount = profile.mitigatingFactors.length;
      
      profile.addMitigatingFactor({
        category: 'financial',
        description: 'Emergency savings fund',
        effectiveness: 'high',
        impact: 40
      });
      
      expect(profile.mitigatingFactors).toHaveLength(initialCount + 1);
      expect(profile.mitigatingFactors[profile.mitigatingFactors.length - 1].description).toBe('Emergency savings fund');
    });
  });

  describe('isExpired', () => {
    test('should return false for non-expired profile', () => {
      const profile = new RiskProfile(validRiskProfileData);
      expect(profile.isExpired()).toBe(false);
    });

    test('should return true for expired profile', () => {
      const expiredData = {
        ...validRiskProfileData,
        validUntil: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
      };
      
      const profile = new RiskProfile(expiredData);
      expect(profile.isExpired()).toBe(true);
    });
  });

  describe('getRiskCategory', () => {
    test('should return correct risk categories', () => {
      const lowRisk = new RiskProfile({ ...validRiskProfileData, overallRiskScore: 20 });
      const mediumRisk = new RiskProfile({ ...validRiskProfileData, overallRiskScore: 40 });
      const highRisk = new RiskProfile({ ...validRiskProfileData, overallRiskScore: 65 });
      const veryHighRisk = new RiskProfile({ ...validRiskProfileData, overallRiskScore: 85 });
      
      expect(lowRisk.getRiskCategory()).toBe('low');
      expect(mediumRisk.getRiskCategory()).toBe('medium');
      expect(highRisk.getRiskCategory()).toBe('high');
      expect(veryHighRisk.getRiskCategory()).toBe('very_high');
    });
  });

  describe('getRecommendations', () => {
    test('should provide category-specific recommendations', () => {
      const highRiskProfile = new RiskProfile({ ...validRiskProfileData, overallRiskScore: 70 });
      const recommendations = highRiskProfile.getRecommendations();
      
      expect(recommendations).toContain('Comprehensive coverage strongly recommended');
      expect(recommendations).toContain('Consider risk mitigation strategies');
    });

    test('should provide dimension-specific recommendations for high scores', () => {
      const profileWithHighHealthRisk = new RiskProfile({
        ...validRiskProfileData,
        riskDimensions: {
          ...validRiskProfileData.riskDimensions,
          health: { ...validRiskProfileData.riskDimensions.health, score: 80 }
        }
      });
      
      const recommendations = profileWithHighHealthRisk.getRecommendations();
      expect(recommendations.some(rec => rec.includes('High health risk detected'))).toBe(true);
    });
  });

  describe('toJSON', () => {
    test('should convert to plain object', () => {
      const profile = new RiskProfile(validRiskProfileData);
      const json = profile.toJSON();
      
      expect(json).toHaveProperty('customerId');
      expect(json).toHaveProperty('assessmentId');
      expect(json).toHaveProperty('overallRiskScore');
      expect(json).toHaveProperty('confidenceLevel');
      expect(json).toHaveProperty('riskDimensions');
      expect(json).toHaveProperty('riskFactors');
      expect(json).toHaveProperty('mitigatingFactors');
      expect(json).toHaveProperty('metadata');
    });
  });
});

describe('Risk Dimension Classes', () => {
  test('HealthRisk should initialize with default values', () => {
    const healthRisk = new HealthRisk();
    expect(healthRisk.score).toBe(0);
    expect(healthRisk.factors).toEqual([]);
    expect(healthRisk.medicalConditions).toEqual([]);
  });

  test('FinancialRisk should initialize with default values', () => {
    const financialRisk = new FinancialRisk();
    expect(financialRisk.score).toBe(0);
    expect(financialRisk.incomeStability).toBe('unknown');
    expect(financialRisk.debtToIncomeRatio).toBe(0);
  });

  test('RiskFactor should generate unique ID', () => {
    const factor1 = new RiskFactor({ description: 'Test factor 1' });
    const factor2 = new RiskFactor({ description: 'Test factor 2' });
    
    expect(factor1.id).toBeDefined();
    expect(factor2.id).toBeDefined();
    expect(factor1.id).not.toBe(factor2.id);
  });

  test('MitigatingFactor should generate unique ID', () => {
    const factor1 = new MitigatingFactor({ description: 'Test mitigation 1' });
    const factor2 = new MitigatingFactor({ description: 'Test mitigation 2' });
    
    expect(factor1.id).toBeDefined();
    expect(factor2.id).toBeDefined();
    expect(factor1.id).not.toBe(factor2.id);
  });
});