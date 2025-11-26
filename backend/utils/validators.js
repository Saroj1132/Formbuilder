const Joi = require('joi');
const validator = require('validator');

const buildFieldSchema = (field) => {
  let schema;

  switch (field.type) {
    case 'text':
    case 'textarea':
      schema = Joi.string();
      
      if (field.validation?.min) {
        schema = schema.min(field.validation.min);
      }
      if (field.validation?.max) {
        schema = schema.max(field.validation.max);
      }
      if (field.validation?.regex) {
        schema = schema.pattern(new RegExp(field.validation.regex));
      }
      break;

    case 'email':
      schema = Joi.string().email();
      break;

    case 'number':
      schema = Joi.number();
      
      if (field.validation?.min !== undefined) {
        schema = schema.min(field.validation.min);
      }
      if (field.validation?.max !== undefined) {
        schema = schema.max(field.validation.max);
      }
      break;

    case 'date':
      schema = Joi.date().iso();
      break;

    case 'select':
    case 'radio':
      if (field.options && field.options.length > 0) {
        schema = Joi.string().valid(...field.options);
      } else {
        schema = Joi.string();
      }
      break;

    case 'checkbox':
      if (field.options && field.options.length > 0) {
        schema = Joi.array().items(Joi.string().valid(...field.options));
      } else {
        schema = Joi.array().items(Joi.string());
      }
      break;

    case 'file':
      schema = Joi.any();
      break;

    default:
      schema = Joi.any();
  }

  if (field.required) {
    schema = schema.required();
  } else {
    schema = schema.optional().allow('', null);
  }

  schema = schema.label(field.label);

  return schema;
};

const buildFormSchema = (form) => {
  const schemaObject = {};

  form.fields.forEach(field => {
    if (field.type !== 'file') {
      schemaObject[field.name] = buildFieldSchema(field);
    }

    if (field.conditionalFields && field.conditionalFields.length > 0) {
      field.conditionalFields.forEach(conditional => {
        conditional.fields.forEach(nestedField => {
          if (nestedField.type !== 'file') {
            schemaObject[nestedField.name] = buildFieldSchema(nestedField);
          }
        });
      });
    }
  });

  return Joi.object(schemaObject).unknown(false);
};

const validateSubmission = (form, answers) => {
  const schema = buildFormSchema(form);
  
  const { error, value } = schema.validate(answers, {
    abortEarly: false, 
    stripUnknown: true 
  });

  if (error) {
    const errors = {};
    error.details.forEach(detail => {
      const fieldName = detail.path[0];
      if (!errors[fieldName]) {
        errors[fieldName] = [];
      }
      errors[fieldName].push(detail.message);
    });

    return {
      isValid: false,
      errors
    };
  }

  return {
    isValid: true,
    errors: {},
    value
  };
};

const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return validator.escape(input);
  }
  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }
  if (typeof input === 'object' && input !== null) {
    const sanitized = {};
    for (const key in input) {
      sanitized[key] = sanitizeInput(input[key]);
    }
    return sanitized;
  }
  return input;
};

/**
 * Validate form creation/update data
 */
const validateFormData = (data) => {
  const schema = Joi.object({
    title: Joi.string().min(1).max(200).required().label('Title'),
    description: Joi.string().max(1000).optional().allow('').label('Description'),
    fields: Joi.array().items(
      Joi.object({
        label: Joi.string().required().label('Field Label'),
        type: Joi.string()
          .valid('text', 'textarea', 'number', 'email', 'date', 'checkbox', 'radio', 'select', 'file')
          .required()
          .label('Field Type'),
        name: Joi.string()
          .pattern(/^[a-zA-Z_][a-zA-Z0-9_]*$/)
          .required()
          .label('Field Name'),
        required: Joi.boolean().default(false),
        options: Joi.array().items(Joi.string()).optional(),
        validation: Joi.object({
          min: Joi.number().optional(),
          max: Joi.number().optional(),
          regex: Joi.string().optional()
        }).optional(),
        fileConfig: Joi.object({
          maxSize: Joi.number().default(5242880),
          allowedTypes: Joi.array().items(Joi.string()).optional(),
          storageType: Joi.string().valid('local', 'base64').default('local')
        }).optional(),
        order: Joi.number().required().label('Field Order'),
        conditionalFields: Joi.array().items(
          Joi.object({
            triggerValue: Joi.string().required(),
            fields: Joi.array().items(Joi.link('...'))
          })
        ).optional()
      })
    ).optional().default([])
  });

  const { error, value } = schema.validate(data, { abortEarly: false });

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors
    };
  }

  return {
    isValid: true,
    value
  };
};

/**
 * Validate field data
 */
const validateFieldData = (data) => {
  const schema = Joi.object({
    label: Joi.string().required().label('Field Label'),
    type: Joi.string()
      .valid('text', 'textarea', 'number', 'email', 'date', 'checkbox', 'radio', 'select', 'file')
      .required()
      .label('Field Type'),
    name: Joi.string()
      .pattern(/^[a-zA-Z_][a-zA-Z0-9_]*$/)
      .required()
      .label('Field Name'),
    required: Joi.boolean().default(false),
    options: Joi.array().items(Joi.string()).optional(),
    validation: Joi.object({
      min: Joi.number().optional(),
      max: Joi.number().optional(),
      regex: Joi.string().optional()
    }).optional(),
    fileConfig: Joi.object({
      maxSize: Joi.number().default(5242880),
      allowedTypes: Joi.array().items(Joi.string()).optional(),
      storageType: Joi.string().valid('local', 'base64').default('local')
    }).optional(),
    order: Joi.number().required().label('Field Order'),
    conditionalFields: Joi.array().items(
      Joi.object({
        triggerValue: Joi.string().required(),
        fields: Joi.array().optional()
      })
    ).optional()
  });

  const { error, value } = schema.validate(data, { abortEarly: false });

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors
    };
  }

  return {
    isValid: true,
    value
  };
};

module.exports = {
  validateSubmission,
  sanitizeInput,
  validateFormData,
  validateFieldData,
  buildFieldSchema,
  buildFormSchema
};
