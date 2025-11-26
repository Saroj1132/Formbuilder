const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  formId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Form', 
    required: true 
  },
  formVersion: { type: Number, required: true },
  formSnapshot: { type: mongoose.Schema.Types.Mixed },
  answers: { 
    type: Map, 
    of: mongoose.Schema.Types.Mixed 
  },
  files: [{
    fieldName: String,
    originalName: String,
    filename: String,
    path: String,
    mimetype: String,
    size: Number,
    base64Data: String // For base64 storage
  }],
  submittedAt: { type: Date, default: Date.now },
  ip: { type: String }
});

submissionSchema.index({ formId: 1, submittedAt: -1 });
submissionSchema.index({ submittedAt: -1 });

module.exports = mongoose.model('Submission', submissionSchema);
