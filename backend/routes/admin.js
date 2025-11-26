const express = require('express');
const router = express.Router();
const Form = require('../models/Form');
const Submission = require('../models/Submission');
const { adminAuth } = require('../middlewares/auth');
const { validateFormData, validateFieldData } = require('../utils/validators');
const { Parser } = require('json2csv');

// All admin routes require authentication
router.use(adminAuth);

// Create a new form
router.post('/forms', async (req, res) => {
  try {
    const validation = validateFormData(req.body);
    
    if (!validation.isValid) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        validationErrors: validation.errors 
      });
    }

    const form = new Form(validation.value);
    await form.save();
    
    res.status(201).json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all forms (admin view) with optional version history
router.get('/forms', async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    
    const forms = await Form.find(filter)
      .sort({ title: 1, version: -1 });
    
    res.json(forms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get form version history
router.get('/forms/:id/versions', async (req, res) => {
  try {
    const currentForm = await Form.findById(req.params.id);
    if (!currentForm) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    const versions = [];
    let form = currentForm;
    
    const allVersions = await Form.find({ 
      $or: [
        { _id: currentForm._id },
        { previousVersionId: currentForm._id },
        { title: currentForm.title }
      ]
    }).sort({ version: -1 });
    
    res.json(allVersions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a specific form
router.get('/forms/:id', async (req, res) => {
  try {
    const form = await Form.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }
    res.json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a form (creates new version if createVersion=true)
router.put('/forms/:id', async (req, res) => {
  try {
    const validation = validateFormData(req.body);
    
    if (!validation.isValid) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        validationErrors: validation.errors 
      });
    }
    
    const createVersion = req.query.createVersion === 'true';
    const currentForm = await Form.findById(req.params.id);
    
    if (!currentForm) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    let updatedForm;
    
    if (createVersion) {
      currentForm.title = validation.value.title;
      currentForm.description = validation.value.description;
      currentForm.fields = validation.value.fields;
      updatedForm = await currentForm.createNewVersion();
    } else {
      updatedForm = await Form.findByIdAndUpdate(
        req.params.id,
        { ...validation.value, updatedAt: Date.now() },
        { new: true, runValidators: true }
      );
    }

    res.json(updatedForm);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a form
router.delete('/forms/:id', async (req, res) => {
  try {
    const form = await Form.findByIdAndDelete(req.params.id);
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    await Submission.deleteMany({ formId: req.params.id });

    res.json({ message: 'Form and associated submissions deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a field to a form
router.post('/forms/:id/fields', async (req, res) => {
  try {
    const form = await Form.findById(req.params.id);
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    const validation = validateFieldData(req.body);
    
    if (!validation.isValid) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        validationErrors: validation.errors 
      });
    }
    
    if (form.fields.some(f => f.name === validation.value.name)) {
      return res.status(400).json({ error: 'Field name must be unique within the form' });
    }

    form.fields.push(validation.value);
    await form.save();

    res.status(201).json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reorder fields (must be before the :fieldId routes)
router.put('/forms/:id/fields/reorder', async (req, res) => {
  try {
    const form = await Form.findById(req.params.id);
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    const { fields } = req.body;
    
    if (!Array.isArray(fields)) {
      return res.status(400).json({ error: 'Fields must be an array' });
    }

    // Update the order of each field
    fields.forEach(({ name, order }) => {
      const field = form.fields.find(f => f.name === name);
      if (field) {
        field.order = order;
      }
    });

    await form.save();
    res.json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a field
router.put('/forms/:formId/fields/:fieldId', async (req, res) => {
  try {
    const form = await Form.findById(req.params.formId);
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    const fieldIndex = form.fields.findIndex(f => f._id.toString() === req.params.fieldId);
    
    if (fieldIndex === -1) {
      return res.status(404).json({ error: 'Field not found' });
    }

    const validation = validateFieldData({
      ...form.fields[fieldIndex].toObject(),
      ...req.body
    });
    
    if (!validation.isValid) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        validationErrors: validation.errors 
      });
    }

    if (req.body.name && form.fields.some((f, idx) => 
      idx !== fieldIndex && f.name === req.body.name
    )) {
      return res.status(400).json({ error: 'Field name must be unique within the form' });
    }

    form.fields[fieldIndex] = validation.value;
    await form.save();

    res.json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a field
router.delete('/forms/:formId/fields/:fieldId', async (req, res) => {
  try {
    const form = await Form.findById(req.params.formId);
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    form.fields = form.fields.filter(f => f._id.toString() !== req.params.fieldId);
    await form.save();

    res.json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all submissions for a form with pagination and filtering
router.get('/forms/:id/submissions', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const filter = { formId: req.params.id };
    
    if (req.query.startDate || req.query.endDate) {
      filter.submittedAt = {};
      if (req.query.startDate) {
        filter.submittedAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.submittedAt.$lte = new Date(req.query.endDate);
      }
    }
    
    if (req.query.version) {
      filter.formVersion = parseInt(req.query.version);
    }
    
    const total = await Submission.countDocuments(filter);
    const submissions = await Submission.find(filter)
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit);
    
    res.json({
      submissions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all submissions (all forms) with pagination and filtering
router.get('/submissions', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    if (req.query.formId) {
      filter.formId = req.query.formId;
    }
    
    if (req.query.startDate || req.query.endDate) {
      filter.submittedAt = {};
      if (req.query.startDate) {
        filter.submittedAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.submittedAt.$lte = new Date(req.query.endDate);
      }
    }
    
    const total = await Submission.countDocuments(filter);
    const submissions = await Submission.find(filter)
      .populate('formId', 'title version')
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit);
    
    res.json({
      submissions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/submissions/export', async (req, res) => {
  try {
    const filter = {};
    
    if (req.query.formId) {
      filter.formId = req.query.formId;
    }
    
    if (req.query.startDate || req.query.endDate) {
      filter.submittedAt = {};
      if (req.query.startDate) {
        filter.submittedAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.submittedAt.$lte = new Date(req.query.endDate);
      }
    }
    
    const submissions = await Submission.find(filter)
      .populate('formId', 'title')
      .sort({ submittedAt: -1 });
    
    if (submissions.length === 0) {
      return res.status(404).json({ error: 'No submissions found' });
    }
    
    const csvData = submissions.map(sub => {
      const row = {
        'Submission ID': sub._id,
        'Form Title': sub.formId?.title || 'N/A',
        'Form Version': sub.formVersion,
        'Submitted At': sub.submittedAt,
        'IP Address': sub.ip || 'N/A'
      };
      
      if (sub.answers) {
        for (const [key, value] of Object.entries(sub.answers)) {
          row[key] = Array.isArray(value) ? value.join(', ') : value;
        }
      }
      
      if (sub.files && sub.files.length > 0) {
        row['Files'] = sub.files.map(f => f.originalName).join(', ');
      }
      
      return row;
    });
    
    const parser = new Parser();
    const csv = parser.parse(csvData);
    
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', `attachment; filename="submissions-${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/forms/:id/submissions/export', async (req, res) => {
  try {
    const filter = { formId: req.params.id };
    
    if (req.query.startDate || req.query.endDate) {
      filter.submittedAt = {};
      if (req.query.startDate) {
        filter.submittedAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.submittedAt.$lte = new Date(req.query.endDate);
      }
    }
    
    if (req.query.version) {
      filter.formVersion = parseInt(req.query.version);
    }
    
    const submissions = await Submission.find(filter)
      .populate('formId', 'title')
      .sort({ submittedAt: -1 });
    
    if (submissions.length === 0) {
      return res.status(404).json({ error: 'No submissions found for this form' });
    }
    
    const csvData = submissions.map(sub => {
      const row = {
        'Submission ID': sub._id,
        'Form Version': sub.formVersion,
        'Submitted At': sub.submittedAt,
        'IP Address': sub.ip || 'N/A'
      };
      
      if (sub.answers) {
        for (const [key, value] of Object.entries(sub.answers)) {
          row[key] = Array.isArray(value) ? value.join(', ') : value;
        }
      }
      
      if (sub.files && sub.files.length > 0) {
        row['Files'] = sub.files.map(f => f.originalName).join(', ');
      }
      
      return row;
    });
    
    const parser = new Parser();
    const csv = parser.parse(csvData);
    
    const form = await Form.findById(req.params.id);
    const filename = form ? `${form.title.replace(/[^a-z0-9]/gi, '_')}-submissions-${Date.now()}.csv` : `submissions-${Date.now()}.csv`;
    
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
