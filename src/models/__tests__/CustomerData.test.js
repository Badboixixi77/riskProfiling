const CustomerData = require('../CustomerData');

describe('CustomerData', () => {
  let validCustomerData;

  beforeEach(() => {
    validCustomerData = {
      personalInfo: {
        age: 35,
        gender: 'female',
        maritalStatus: 'married',
        familySize: 4,
        education: 'secondary',
        location: {
          country: 'kenya',
          region: 'nairobi',
          city: 'nairobi'
        }
      },
      financialInfo: {
        monthlyIncome: 15000,
        incomeStability: 'stable',
        employmentType: 'employed',
        dependents: 2,
        existingDebts: [
          {
            type: 'personal_loan',
            amount: 50000,
            monthlyPayment: 2500
          }
        ],
        savingsAmount: 25000
      },
      healthInfo: {
        medicalHistory: [
          {
            condition: 'hypertension',
            severity: 'mild',
            treatmentStatus: 'managed'
          }
        ],
        lifestyle: {
          smokingStatus: 'never',
          alcoholConsumption: 'light',
          exerciseFrequency: 'moderate'
        },
        healthBehaviors: ['regular_checkups'],
        familyMedicalHistory: {
          diabetes: true,
          heartDisease: false,
          cancer: false,
          other: ['asthma']
        }
      },
      preferences: {
        language: 'en',
        communicationStyle: 'casual',
        budgetConstraints: {
          maxMonthlyPremium: 1000,
          preferredPaymentFrequency: 'monthly'
        },
        coveragePriorities: ['health', 'life']
      }
    };
  });

  describe('constructor', () => {
    test('should create CustomerData with provided data', () => {
      const customer = new CustomerData(validCustomerData);
      expect(customer.personalInfo.age).toBe(35);
      expect(customer.financialInfo.monthlyIncome).toBe(15000);
    });

    test('should create CustomerData with empty data when no data provided', () => {
      const customer = new CustomerData();
      expect(customer.personalInfo).toEqual({});
      expect(customer.financialInfo).toEqual({});
      expect(customer.createdAt).toBeInstanceOf(Date);
    });
  });

  describe('validate', () => {
    test('should validate correct customer data', () => {
      const customer = new CustomerData(validCustomerData);
      const result = customer.validate();
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should return validation errors for invalid data', () => {
      const invalidData = {
        personalInfo: {
          age: 15, // Too young
          familySize: -1, // Invalid
          location: {} // Missing required country
        },
        financialInfo: {
          monthlyIncome: -1000 // Negative income
        }
      };
      
      const customer = new CustomerData(invalidData);
      const result = customer.validate();
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should validate required fields', () => {
      const incompleteData = {
        personalInfo: {
          age: 30
          // Missing required fields
        }
      };
      
      const customer = new CustomerData(incompleteData);
      const result = customer.validate();
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.field.includes('familySize'))).toBe(true);
      expect(result.errors.some(error => error.field.includes('location'))).toBe(true);
    });
  });

  describe('sanitize', () => {
    test('should sanitize numeric fields', () => {
      const dirtyData = {
        personalInfo: {
          age: '35.7', // String that should be integer
          familySize: '4.2' // String that should be integer
        },
        financialInfo: {
          monthlyIncome: '15000.50', // String that should be number
          savingsAmount: '-100' // Negative that should be positive
        }
      };
      
      const customer = new CustomerData(dirtyData);
      const sanitized = customer.sanitize();
      
      expect(sanitized.personalInfo.age).toBe(35);
      expect(sanitized.personalInfo.familySize).toBe(4);
      expect(sanitized.financialInfo.monthlyIncome).toBe(15000.50);
      expect(sanitized.financialInfo.savingsAmount).toBe(0);
    });

    test('should sanitize location data', () => {
      const dirtyData = {
        personalInfo: {
          location: {
            country: '  KENYA  ',
            region: '  Nairobi  ',
            city: '  NAIROBI CITY  '
          }
        }
      };
      
      const customer = new CustomerData(dirtyData);
      const sanitized = customer.sanitize();
      
      expect(sanitized.personalInfo.location.country).toBe('kenya');
      expect(sanitized.personalInfo.location.region).toBe('nairobi');
      expect(sanitized.personalInfo.location.city).toBe('nairobi city');
    });
  });

  describe('checkCompleteness', () => {
    test('should return complete status for complete data', () => {
      const customer = new CustomerData(validCustomerData);
      const result = customer.checkCompleteness();
      
      expect(result.isComplete).toBe(true);
      expect(result.missingFields).toHaveLength(0);
      expect(result.completionPercentage).toBe(100);
    });

    test('should identify missing required fields', () => {
      const incompleteData = {
        personalInfo: {
          age: 30
          // Missing familySize and location
        },
        financialInfo: {
          // Missing monthlyIncome and employmentType
        }
      };
      
      const customer = new CustomerData(incompleteData);
      const result = customer.checkCompleteness();
      
      expect(result.isComplete).toBe(false);
      expect(result.missingFields).toContain('personalInfo.familySize');
      expect(result.missingFields).toContain('personalInfo.location');
      expect(result.missingFields).toContain('financialInfo.monthlyIncome');
      expect(result.missingFields).toContain('financialInfo.employmentType');
      expect(result.completionPercentage).toBeLessThan(100);
    });
  });

  describe('getNestedValue', () => {
    test('should get nested property values', () => {
      const customer = new CustomerData(validCustomerData);
      
      expect(customer.getNestedValue('personalInfo.age')).toBe(35);
      expect(customer.getNestedValue('personalInfo.location.country')).toBe('kenya');
      expect(customer.getNestedValue('financialInfo.monthlyIncome')).toBe(15000);
      expect(customer.getNestedValue('nonexistent.field')).toBeUndefined();
    });
  });

  describe('update', () => {
    test('should update customer data with new information', () => {
      const customer = new CustomerData(validCustomerData);
      const updates = {
        personalInfo: {
          age: 36
        },
        financialInfo: {
          monthlyIncome: 18000
        }
      };
      
      const updated = customer.update(updates);
      
      expect(updated.personalInfo.age).toBe(36);
      expect(updated.financialInfo.monthlyIncome).toBe(18000);
      expect(updated.personalInfo.gender).toBe('female'); // Should preserve existing data
      expect(updated.updatedAt).toBeInstanceOf(Date);
      expect(updated.createdAt).toEqual(customer.createdAt);
    });
  });

  describe('toJSON', () => {
    test('should convert to plain object', () => {
      const customer = new CustomerData(validCustomerData);
      const json = customer.toJSON();
      
      expect(json).toHaveProperty('personalInfo');
      expect(json).toHaveProperty('financialInfo');
      expect(json).toHaveProperty('healthInfo');
      expect(json).toHaveProperty('preferences');
      expect(json).toHaveProperty('createdAt');
      expect(json).toHaveProperty('updatedAt');
      expect(json.personalInfo.age).toBe(35);
    });
  });
});