/**
 * Validation utilities for customer data processing
 */

/**
 * Validates if input is a valid email address
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validates if input is a valid phone number (basic validation)
 * @param {string} phone - Phone number to validate
 * @returns {boolean} True if valid phone number
 */
function isValidPhone(phone) {
  const phoneRegex = /^\+?[\d\s\-\(\)]{7,15}$/;
  return phoneRegex.test(phone);
}

/**
 * Sanitizes string input by trimming and removing special characters
 * @param {string} input - String to sanitize
 * @returns {string} Sanitized string
 */
function sanitizeString(input) {
  if (typeof input !== 'string') return '';
  return input.trim().replace(/[<>\"'&]/g, '');
}

/**
 * Validates if age is within reasonable range for insurance
 * @param {number} age - Age to validate
 * @returns {boolean} True if valid age
 */
function isValidAge(age) {
  return Number.isInteger(age) && age >= 18 && age <= 100;
}

/**
 * Validates if income amount is reasonable
 * @param {number} income - Monthly income to validate
 * @returns {boolean} True if valid income
 */
function isValidIncome(income) {
  return typeof income === 'number' && income >= 0 && income <= 1000000;
}

/**
 * Checks if required fields are present in an object
 * @param {Object} data - Data object to check
 * @param {Array} requiredFields - Array of required field paths
 * @returns {Object} Validation result with missing fields
 */
function checkRequiredFields(data, requiredFields) {
  const missingFields = [];
  
  requiredFields.forEach(field => {
    const value = getNestedValue(data, field);
    if (value === undefined || value === null || value === '') {
      missingFields.push(field);
    }
  });
  
  return {
    isValid: missingFields.length === 0,
    missingFields
  };
}

/**
 * Gets nested property value using dot notation
 * @param {Object} obj - Object to search
 * @param {string} path - Dot notation path
 * @returns {*} Property value or undefined
 */
function getNestedValue(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

/**
 * Validates geographic coordinates
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @returns {boolean} True if valid coordinates
 */
function isValidCoordinates(latitude, longitude) {
  return (
    typeof latitude === 'number' && 
    typeof longitude === 'number' &&
    latitude >= -90 && latitude <= 90 &&
    longitude >= -180 && longitude <= 180
  );
}

/**
 * Validates if a value is within an acceptable range
 * @param {number} value - Value to check
 * @param {number} min - Minimum acceptable value
 * @param {number} max - Maximum acceptable value
 * @returns {boolean} True if within range
 */
function isWithinRange(value, min, max) {
  return typeof value === 'number' && value >= min && value <= max;
}

module.exports = {
  isValidEmail,
  isValidPhone,
  sanitizeString,
  isValidAge,
  isValidIncome,
  checkRequiredFields,
  getNestedValue,
  isValidCoordinates,
  isWithinRange
};