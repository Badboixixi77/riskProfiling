const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');

/**
 * Risk Profile Model
 * Represents comprehensive risk assessment results for a customer
 */
class RiskProfile {
  constructor(data = {}) {
    this.customerId = data.customerId || null;
    this.assessmentId = data.assessmentId || uuidv4();
    this.createdAt = data.createdAt || new Date();
    this.validUntil = data.validUntil || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year from now
    
    this.overallRiskScore = data.overallRiskScore || 0;
    this.confidenceLevel = data.confidenceLevel || 0;
    
    this.riskDimensions = {
      health: data.riskDimensions?.health || new HealthRisk(),
      financial: data.riskDimensions?.financial || new FinancialRisk(),
      environmental: data.riskDimensions?.environmental || new EnvironmentalRisk(),
      occupational: data.riskDimensions?.occupational || new OccupationalRisk()
    };
    
    this.riskFactors = data.riskFactors || [];
    this.mitigatingFactors = data.mitigatingFactors || [];
    
    this.metadata = {
      assessmentMethod: data.metadata?.assessmentMethod || 'automated',
      dataQuality: data.metadata?.dataQuality || 0,
      reviewRequired: data.metadata?.reviewRequired || false,
      ...data.metadata
    };
  }

  /**
   * Validates risk profile data
   * @returns {Object} Validation result
   */
  validate() {
    const { error, value } = RiskProfile.schema.validate(this, { 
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
   * Calculates overall risk score from individual dimensions
   * @returns {number} Calculated overall risk score (0-100)
   */
  calculateOverallRiskScore() {
    const weights = {
      health: 0.3,
      financial: 0.25,
      environmental: 0.25,
      occupational: 0.2
    };

    const weightedScore = 
      (this.riskDimensions.health.score * weights.health) +
      (this.riskDimensions.financial.score * weights.financial) +
      (this.riskDimensions.environmental.score * weights.environmental) +
      (this.riskDimensions.occupational.score * weights.occupational);

    this.overallRiskScore = Math.round(weightedScore);
    return this.overallRiskScore;
  }

  /**
   * Calculates confidence level based on data quality and completeness
   * @returns {number} Confidence level (0-100)
   */
  calculateConfidenceLevel() {
    const dataQualityScore = this.metadata.dataQuality;
    const completenessScore = this.getCompletenessScore();
    const factorCount = this.riskFactors.length;
    
    // Base confidence on data quality and completeness
    let confidence = (dataQualityScore * 0.4) + (completenessScore * 0.4);
    
    // Boost confidence if we have sufficient risk factors
    if (factorCount >= 5) {
      confidence += 20;
    } else if (factorCount >= 3) {
      confidence += 10;
    }
    
    this.confidenceLevel = Math.min(100, Math.round(confidence));
    return this.confidenceLevel;
  }

  /**
   * Gets completeness score based on available risk dimension data
   * @returns {number} Completeness score (0-100)
   */
  getCompletenessScore() {
    const dimensions = Object.values(this.riskDimensions);
    const completeDimensions = dimensions.filter(dim => dim.score > 0).length;
    return Math.round((completeDimensions / dimensions.length) * 100);
  }

  /**
   * Adds a risk factor to the profile
   * @param {Object} riskFactor - Risk factor to add
   */
  addRiskFactor(riskFactor) {
    const factor = new RiskFactor(riskFactor);
    this.riskFactors.push(factor);
  }

  /**
   * Adds a mitigating factor to the profile
   * @param {Object} mitigatingFactor - Mitigating factor to add
   */
  addMitigatingFactor(mitigatingFactor) {
    const factor = new MitigatingFactor(mitigatingFactor);
    this.mitigatingFactors.push(factor);
  }

  /**
   * Checks if the risk profile is expired
   * @returns {boolean} True if expired
   */
  isExpired() {
    return new Date() > this.validUntil;
  }

  /**
   * Gets risk category based on overall score
   * @returns {string} Risk category (low, medium, high, very_high)
   */
  getRiskCategory() {
    if (this.overallRiskScore <= 25) return 'low';
    if (this.overallRiskScore <= 50) return 'medium';
    if (this.overallRiskScore <= 75) return 'high';
    return 'very_high';
  }

  /**
   * Gets recommendations based on risk profile
   * @returns {Array} Array of recommendations
   */
  getRecommendations() {
    const recommendations = [];
    const category = this.getRiskCategory();
    
    // Add category-specific recommendations
    switch (category) {
      case 'low':
        recommendations.push('Consider basic coverage with lower premiums');
        break;
      case 'medium':
        recommendations.push('Standard coverage recommended');
        break;
      case 'high':
        recommendations.push('Comprehensive coverage strongly recommended');
        recommendations.push('Consider risk mitigation strategies');
        break;
      case 'very_high':
        recommendations.push('Maximum coverage recommended');
        recommendations.push('Immediate risk mitigation required');
        recommendations.push('Regular risk reassessment needed');
        break;
    }
    
    // Add dimension-specific recommendations
    Object.entries(this.riskDimensions).forEach(([dimension, risk]) => {
      if (risk.score > 70) {
        recommendations.push(`High ${dimension} risk detected - specialized coverage recommended`);
      }
    });
    
    return recommendations;
  }

  /**
   * Converts to plain object for storage/transmission
   * @returns {Object} Plain object representation
   */
  toJSON() {
    return {
      customerId: this.customerId,
      assessmentId: this.assessmentId,
      createdAt: this.createdAt,
      validUntil: this.validUntil,
      overallRiskScore: this.overallRiskScore,
      confidenceLevel: this.confidenceLevel,
      riskDimensions: this.riskDimensions,
      riskFactors: this.riskFactors,
      mitigatingFactors: this.mitigatingFactors,
      metadata: this.metadata
    };
  }
}

/**
 * Health Risk dimension
 */
class HealthRisk {
  constructor(data = {}) {
    this.score = data.score || 0;
    this.factors = data.factors || [];
    this.medicalConditions = data.medicalConditions || [];
    this.lifestyleRisks = data.lifestyleRisks || [];
    this.familyHistory = data.familyHistory || [];
  }
}

/**
 * Financial Risk dimension
 */
class FinancialRisk {
  constructor(data = {}) {
    this.score = data.score || 0;
    this.factors = data.factors || [];
    this.incomeStability = data.incomeStability || 'unknown';
    this.debtToIncomeRatio = data.debtToIncomeRatio || 0;
    this.savingsRatio = data.savingsRatio || 0;
    this.employmentRisk = data.employmentRisk || 'unknown';
  }
}

/**
 * Environmental Risk dimension
 */
class EnvironmentalRisk {
  constructor(data = {}) {
    this.score = data.score || 0;
    this.factors = data.factors || [];
    this.geographicRisks = data.geographicRisks || [];
    this.climateRisks = data.climateRisks || [];
    this.naturalDisasterRisk = data.naturalDisasterRisk || 'unknown';
  }
}

/**
 * Occupational Risk dimension
 */
class OccupationalRisk {
  constructor(data = {}) {
    this.score = data.score || 0;
    this.factors = data.factors || [];
    this.jobCategory = data.jobCategory || 'unknown';
    this.workplaceSafety = data.workplaceSafety || 'unknown';
    this.incomeVariability = data.incomeVariability || 'unknown';
  }
}

/**
 * Risk Factor
 */
class RiskFactor {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.category = data.category || 'general';
    this.description = data.description || '';
    this.severity = data.severity || 'medium';
    this.impact = data.impact || 0;
    this.likelihood = data.likelihood || 0;
    this.source = data.source || 'assessment';
  }
}

/**
 * Mitigating Factor
 */
class MitigatingFactor {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.category = data.category || 'general';
    this.description = data.description || '';
    this.effectiveness = data.effectiveness || 'medium';
    this.impact = data.impact || 0;
    this.source = data.source || 'assessment';
  }
}

// Validation schema
RiskProfile.schema = Joi.object({
  customerId: Joi.string().required(),
  assessmentId: Joi.string().required(),
  createdAt: Joi.date().required(),
  validUntil: Joi.date().required(),
  
  overallRiskScore: Joi.number().min(0).max(100).required(),
  confidenceLevel: Joi.number().min(0).max(100).required(),
  
  riskDimensions: Joi.object({
    health: Joi.object({
      score: Joi.number().min(0).max(100),
      factors: Joi.array().items(Joi.string()),
      medicalConditions: Joi.array().items(Joi.string()),
      lifestyleRisks: Joi.array().items(Joi.string()),
      familyHistory: Joi.array().items(Joi.string())
    }),
    financial: Joi.object({
      score: Joi.number().min(0).max(100),
      factors: Joi.array().items(Joi.string()),
      incomeStability: Joi.string().valid('very_stable', 'stable', 'variable', 'unstable', 'unknown'),
      debtToIncomeRatio: Joi.number().min(0).max(100),
      savingsRatio: Joi.number().min(0).max(100),
      employmentRisk: Joi.string().valid('low', 'medium', 'high', 'unknown')
    }),
    environmental: Joi.object({
      score: Joi.number().min(0).max(100),
      factors: Joi.array().items(Joi.string()),
      geographicRisks: Joi.array().items(Joi.string()),
      climateRisks: Joi.array().items(Joi.string()),
      naturalDisasterRisk: Joi.string().valid('low', 'medium', 'high', 'unknown')
    }),
    occupational: Joi.object({
      score: Joi.number().min(0).max(100),
      factors: Joi.array().items(Joi.string()),
      jobCategory: Joi.string(),
      workplaceSafety: Joi.string().valid('excellent', 'good', 'fair', 'poor', 'unknown'),
      incomeVariability: Joi.string().valid('low', 'medium', 'high', 'unknown')
    })
  }).required(),
  
  riskFactors: Joi.array().items(
    Joi.object({
      id: Joi.string(),
      category: Joi.string().valid('health', 'financial', 'environmental', 'occupational', 'general'),
      description: Joi.string().required(),
      severity: Joi.string().valid('low', 'medium', 'high', 'critical'),
      impact: Joi.number().min(0).max(100),
      likelihood: Joi.number().min(0).max(100),
      source: Joi.string()
    })
  ),
  
  mitigatingFactors: Joi.array().items(
    Joi.object({
      id: Joi.string(),
      category: Joi.string().valid('health', 'financial', 'environmental', 'occupational', 'general'),
      description: Joi.string().required(),
      effectiveness: Joi.string().valid('low', 'medium', 'high'),
      impact: Joi.number().min(0).max(100),
      source: Joi.string()
    })
  ),
  
  metadata: Joi.object({
    assessmentMethod: Joi.string().valid('automated', 'manual', 'hybrid'),
    dataQuality: Joi.number().min(0).max(100),
    reviewRequired: Joi.boolean()
  })
});

module.exports = { 
  RiskProfile, 
  HealthRisk, 
  FinancialRisk, 
  EnvironmentalRisk, 
  OccupationalRisk, 
  RiskFactor, 
  MitigatingFactor 
};