const express = require('express');
const router = express.Router();
const Form = require('../models/Form');
const Submission = require('../models/Submission');
const { validateSubmission, sanitizeInput } = require('../utils/validators');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for any file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// Submit a form response (public)
router.post('/', upload.any(), async (req, res) => {
  try {
    let formId = req.body.formId;
    let answers = req.body.answers;
    
    if (typeof answers === 'string') {
      try {
        answers = JSON.parse(answers);
      } catch (e) {
        return res.status(400).json({ error: 'Invalid answers format' });
      }
    }

    if (!formId || !answers) {
      return res.status(400).json({ error: 'formId and answers are required' });
    }

    const form = await Form.findOne({ _id: formId, isActive: true });
    if (!form) {
      return res.status(404).json({ error: 'Form not found or inactive' });
    }

    const fileData = [];
    const fileFields = form.fields.filter(f => f.type === 'file');
    
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const field = fileFields.find(f => f.name === file.fieldname);
        
        if (field) {
          if (field.fileConfig && field.fileConfig.maxSize && file.size > field.fileConfig.maxSize) {
            fs.unlinkSync(file.path);
            return res.status(400).json({ 
              error: `File ${file.originalname} exceeds maximum size of ${field.fileConfig.maxSize} bytes` 
            });
          }
          
          if (field.fileConfig && field.fileConfig.allowedTypes && field.fileConfig.allowedTypes.length > 0) {
            if (!field.fileConfig.allowedTypes.includes(file.mimetype)) {
              fs.unlinkSync(file.path);
              return res.status(400).json({ 
                error: `File type ${file.mimetype} is not allowed for field ${field.label}` 
              });
            }
          }
          
          if (field.fileConfig && field.fileConfig.storageType === 'base64') {
            const fileContent = fs.readFileSync(file.path);
            const base64 = fileContent.toString('base64');
            
            fileData.push({
              fieldName: file.fieldname,
              originalName: file.originalname,
              mimetype: file.mimetype,
              size: file.size,
              base64Data: base64
            });
            
            fs.unlinkSync(file.path);
          } else {
            fileData.push({
              fieldName: file.fieldname,
              originalName: file.originalname,
              filename: file.filename,
              path: `uploads/${file.filename}`, 
              mimetype: file.mimetype,
              size: file.size
            });
          }
        }
      }
    }

    const sanitizedAnswers = sanitizeInput(answers);

    const validation = validateSubmission(form, sanitizedAnswers);
    
    if (!validation.isValid) {
      if (req.files) {
        req.files.forEach(file => {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        });
      }
      
      return res.status(400).json({ 
        error: 'Validation failed', 
        validationErrors: validation.errors 
      });
    }

    const fileValidationErrors = {};
    fileFields.forEach(field => {
      if (field.required) {
        const hasFile = req.files && req.files.some(f => f.fieldname === field.name);
        if (!hasFile) {
          fileValidationErrors[field.name] = [`${field.label} is required`];
        }
      }
    });

    if (Object.keys(fileValidationErrors).length > 0) {
      if (req.files) {
        req.files.forEach(file => {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        });
      }
      
      return res.status(400).json({ 
        error: 'Validation failed', 
        validationErrors: fileValidationErrors 
      });
    }

    const submission = new Submission({
      formId: form._id,
      formVersion: form.version,
      formSnapshot: {
        title: form.title,
        description: form.description,
        fields: form.fields
      },
      answers: sanitizedAnswers,
      files: fileData,
      ip: req.ip || req.socket.remoteAddress
    });

    await submission.save();

    res.status(201).json({ 
      message: 'Form submitted successfully',
      submissionId: submission._id
    });
  } catch (error) {
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }
    
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
