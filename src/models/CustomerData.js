const Joi = require('joi');

/**
 * Customer Data Model with comprehensive validation
 * Represents all customer information collected during risk profiling
 */
class CustomerData {
  constructor(data = {}) {
    this.personalInfo = data.personalInfo || {};
    this.financialInfo = data.financialInfo || {};
    this.healthInfo = data.healthInfo || {};
    this.preferences = data.preferences || {};
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  /**
   * Validates customer data against schema
   * @returns {Object} Validation result with error details
   */
  validate() {
    const { error, value } = CustomerData.schema.validate(this, { 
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
   * Sanitizes and normalizes customer data
   * @returns {CustomerData} Sanitized customer data
   */
  sanitize() {
    const sanitized = new CustomerData();
    
    // Deep copy all data first
    sanitized.personalInfo = JSON.parse(JSON.stringify(this.personalInfo));
    sanitized.financialInfo = JSON.parse(JSON.stringify(this.financialInfo));
    sanitized.healthInfo = JSON.parse(JSON.stringify(this.healthInfo));
    sanitized.preferences = JSON.parse(JSON.stringify(this.preferences));
    
    // Sanitize personal info
    if (sanitized.personalInfo.age) {
      sanitized.personalInfo.age = Math.max(0, Math.min(150, parseInt(sanitized.personalInfo.age)));
    }
    
    if (sanitized.personalInfo.familySize) {
      sanitized.personalInfo.familySize = Math.max(1, parseInt(sanitized.personalInfo.familySize));
    }
    
    if (sanitized.personalInfo.location) {
      if (sanitized.personalInfo.location.country) {
        sanitized.personalInfo.location.country = sanitized.personalInfo.location.country.trim().toLowerCase();
      }
      if (sanitized.personalInfo.location.region) {
        sanitized.personalInfo.location.region = sanitized.personalInfo.location.region.trim().toLowerCase();
      }
      if (sanitized.personalInfo.location.city) {
        sanitized.personalInfo.location.city = sanitized.personalInfo.location.city.trim().toLowerCase();
      }
    }

    // Sanitize financial info
    if (sanitized.financialInfo.monthlyIncome !== undefined) {
      sanitized.financialInfo.monthlyIncome = Math.max(0, parseFloat(sanitized.financialInfo.monthlyIncome));
    }
    
    if (sanitized.financialInfo.savingsAmount !== undefined) {
      sanitized.financialInfo.savingsAmount = Math.max(0, parseFloat(sanitized.financialInfo.savingsAmount));
    }
    
    if (sanitized.financialInfo.dependents !== undefined) {
      sanitized.financialInfo.dependents = Math.max(0, parseInt(sanitized.financialInfo.dependents));
    }
    
    return sanitized;
  }

  /**
   * Checks if customer data is complete for risk assessment
   * @returns {Object} Completeness status and missing fields
   */
  checkCompleteness() {
    const requiredFields = [
      'personalInfo.age',
      'personalInfo.familySize',
      'personalInfo.location',
      'financialInfo.monthlyIncome',
      'financialInfo.employmentType'
    ];

    const missingFields = [];
    
    requiredFields.forEach(field => {
      const fieldValue = this.getNestedValue(field);
      if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
        missingFields.push(field);
      }
    });

    return {
      isComplete: missingFields.length === 0,
      missingFields,
      completionPercentage: Math.round(((requiredFields.length - missingFields.length) / requiredFields.length) * 100)
    };
  }

  /**
   * Gets nested property value using dot notation
   * @param {string} path - Dot notation path (e.g., 'personalInfo.age')
   * @returns {*} Property value or undefined
   */
  getNestedValue(path) {
    return path.split('.').reduce((obj, key) => obj?.[key], this);
  }

  /**
   * Updates customer data with new information
   * @param {Object} updates - New data to merge
   * @returns {CustomerData} Updated customer data
   */
  update(updates) {
    const updated = new CustomerData({
      personalInfo: { ...this.personalInfo, ...updates.personalInfo },
      financialInfo: { ...this.financialInfo, ...updates.financialInfo },
      healthInfo: { ...this.healthInfo, ...updates.healthInfo },
      preferences: { ...this.preferences, ...updates.preferences },
      createdAt: this.createdAt,
      updatedAt: new Date()
    });
    
    return updated;
  }

  /**
   * Converts to plain object for storage/transmission
   * @returns {Object} Plain object representation
   */
  toJSON() {
    return {
      personalInfo: this.personalInfo,
      financialInfo: this.financialInfo,
      healthInfo: this.healthInfo,
      preferences: this.preferences,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

// Validation schema using Joi
CustomerData.schema = Joi.object({
  personalInfo: Joi.object({
    age: Joi.number().integer().min(18).max(100).required(),
    gender: Joi.string().valid('male', 'female', 'other', 'prefer_not_to_say'),
    maritalStatus: Joi.string().valid('single', 'married', 'divorced', 'widowed'),
    familySize: Joi.number().integer().min(1).max(20).required(),
    education: Joi.string().valid('none', 'primary', 'secondary', 'tertiary', 'vocational'),
    location: Joi.object({
      country: Joi.string().required(),
      region: Joi.string(),
      city: Joi.string(),
      coordinates: Joi.object({
        latitude: Joi.number().min(-90).max(90),
        longitude: Joi.number().min(-180).max(180)
      })
    }).required()
  }).required(),

  financialInfo: Joi.object({
    monthlyIncome: Joi.number().min(0).required(),
    incomeStability: Joi.string().valid('very_stable', 'stable', 'variable', 'unstable'),
    employmentType: Joi.string().valid('employed', 'self_employed', 'unemployed', 'retired', 'student').required(),
    dependents: Joi.number().integer().min(0).max(20),
    existingDebts: Joi.array().items(
      Joi.object({
        type: Joi.string().valid('mortgage', 'personal_loan', 'credit_card', 'other'),
        amount: Joi.number().min(0),
        monthlyPayment: Joi.number().min(0)
      })
    ),
    savingsAmount: Joi.number().min(0)
  }).required(),

  healthInfo: Joi.object({
    medicalHistory: Joi.array().items(
      Joi.object({
        condition: Joi.string().required(),
        severity: Joi.string().valid('mild', 'moderate', 'severe'),
        treatmentStatus: Joi.string().valid('ongoing', 'resolved', 'managed')
      })
    ),
    lifestyle: Joi.object({
      smokingStatus: Joi.string().valid('never', 'former', 'current'),
      alcoholConsumption: Joi.string().valid('none', 'light', 'moderate', 'heavy'),
      exerciseFrequency: Joi.string().valid('none', 'light', 'moderate', 'heavy')
    }),
    healthBehaviors: Joi.array().items(Joi.string()),
    familyMedicalHistory: Joi.object({
      diabetes: Joi.boolean(),
      heartDisease: Joi.boolean(),
      cancer: Joi.boolean(),
      other: Joi.array().items(Joi.string())
    })
  }),

  preferences: Joi.object({
    language: Joi.string().default('en'),
    communicationStyle: Joi.string().valid('formal', 'casual', 'simple'),
    budgetConstraints: Joi.object({
      maxMonthlyPremium: Joi.number().min(0),
      preferredPaymentFrequency: Joi.string().valid('monthly', 'quarterly', 'annually')
    }),
    coveragePriorities: Joi.array().items(
      Joi.string().valid('health', 'life', 'property', 'disability', 'crop')
    )
  }),

  createdAt: Joi.date(),
  updatedAt: Joi.date()
});

module.exports = CustomerData;