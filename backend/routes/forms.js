const express = require('express');
const router = express.Router();
const Form = require('../models/Form');

// Get all available forms (public)
router.get('/', async (req, res) => {
  try {
    const forms = await Form.find()
      .select('title description createdAt')
      .sort({ createdAt: -1 });
    
    res.json(forms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a specific form with all fields (public)
router.get('/:id', async (req, res) => {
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

module.exports = router;
