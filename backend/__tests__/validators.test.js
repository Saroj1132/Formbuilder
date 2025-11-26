const { 
  validateFormData, 
  validateFieldData, 
  validateSubmission,
  sanitizeInput 
} = require('../utils/validators');

describe('Validators', () => {
  describe('validateFormData', () => {
    test('should validate valid form data', () => {
      const validForm = {
        title: 'Contact Form',
        description: 'Get in touch',
        fields: [
          {
            label: 'Name',
            type: 'text',
            name: 'name',
            required: true,
            order: 0
          }
        ]
      };
      
      const result = validateFormData(validForm);
      expect(result.isValid).toBe(true);
      expect(result.value).toBeDefined();
    });

    test('should reject form without title', () => {
      const invalidForm = {
        description: 'Test',
        fields: []
      };
      
      const result = validateFormData(invalidForm);
      expect(result.isValid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should reject form with invalid field type', () => {
      const invalidForm = {
        title: 'Test Form',
        fields: [
          {
            label: 'Test',
            type: 'invalid_type',
            name: 'test',
            order: 0
          }
        ]
      };
      
      const result = validateFormData(invalidForm);
      expect(result.isValid).toBe(false);
    });
  });

  describe('validateFieldData', () => {
    test('should validate valid field data', () => {
      const validField = {
        label: 'Email',
        type: 'email',
        name: 'email',
        required: true,
        order: 0
      };
      
      const result = validateFieldData(validField);
      expect(result.isValid).toBe(true);
    });

    test('should reject field with invalid name', () => {
      const invalidField = {
        label: 'Test',
        type: 'text',
        name: '123invalid',
        order: 0
      };
      
      const result = validateFieldData(invalidField);
      expect(result.isValid).toBe(false);
    });

    test('should validate file field with config', () => {
      const fileField = {
        label: 'Upload',
        type: 'file',
        name: 'upload',
        required: false,
        order: 0,
        fileConfig: {
          maxSize: 5242880,
          allowedTypes: ['image/jpeg', 'image/png'],
          storageType: 'local'
        }
      };
      
      const result = validateFieldData(fileField);
      expect(result.isValid).toBe(true);
    });
  });

  describe('validateSubmission', () => {
    const mockForm = {
      fields: [
        {
          label: 'Name',
          type: 'text',
          name: 'name',
          required: true,
          order: 0,
          validation: { min: 2, max: 50 }
        },
        {
          label: 'Email',
          type: 'email',
          name: 'email',
          required: true,
          order: 1
        },
        {
          label: 'Age',
          type: 'number',
          name: 'age',
          required: false,
          order: 2,
          validation: { min: 18, max: 100 }
        }
      ]
    };

    test('should validate valid submission', () => {
      const validSubmission = {
        name: 'John Doe',
        email: 'john@example.com',
        age: 25
      };
      
      const result = validateSubmission(mockForm, validSubmission);
      expect(result.isValid).toBe(true);
    });

    test('should reject submission with invalid email', () => {
      const invalidSubmission = {
        name: 'John',
        email: 'not-an-email',
        age: 25
      };
      
      const result = validateSubmission(mockForm, invalidSubmission);
      expect(result.isValid).toBe(false);
      expect(result.errors.email).toBeDefined();
    });

    test('should reject submission with missing required field', () => {
      const missingRequired = {
        email: 'john@example.com'
      };
      
      const result = validateSubmission(mockForm, missingRequired);
      expect(result.isValid).toBe(false);
      expect(result.errors.name).toBeDefined();
    });

    test('should reject submission with number out of range', () => {
      const outOfRange = {
        name: 'John',
        email: 'john@example.com',
        age: 150
      };
      
      const result = validateSubmission(mockForm, outOfRange);
      expect(result.isValid).toBe(false);
      expect(result.errors.age).toBeDefined();
    });
  });

  describe('sanitizeInput', () => {
    test('should sanitize string input', () => {
      const input = '<script>alert("xss")</script>';
      const sanitized = sanitizeInput(input);
      expect(sanitized).not.toContain('<script>');
    });

    test('should sanitize object input', () => {
      const input = {
        name: '<b>John</b>',
        email: 'test@example.com'
      };
      const sanitized = sanitizeInput(input);
      expect(sanitized.name).not.toContain('<b>');
    });

    test('should sanitize array input', () => {
      const input = ['<script>test</script>', 'normal'];
      const sanitized = sanitizeInput(input);
      expect(sanitized[0]).not.toContain('<script>');
    });
  });
});
