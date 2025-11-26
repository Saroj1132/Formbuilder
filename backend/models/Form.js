const mongoose = require('mongoose');

const fieldSchema = new mongoose.Schema({
  label: { type: String, required: true },
  type: { 
    type: String, 
    required: true,
    enum: ['text', 'textarea', 'number', 'email', 'date', 'checkbox', 'radio', 'select', 'file']
  },
  name: { type: String, required: true },
  required: { type: Boolean, default: false },
  options: [{ type: String }],
  validation: {
    min: Number,
    max: Number,
    regex: String
  },
  fileConfig: {
    maxSize: { type: Number, default: 5242880 },
    allowedTypes: [{ type: String }],
    storageType: { type: String, enum: ['local', 'base64'], default: 'local' }
  },
  order: { type: Number, required: true },
  conditionalFields: [{
    triggerValue: String,
    fields: [this]
  }]
}, { _id: true });

const formSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  fields: [fieldSchema],
  version: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true },
  previousVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Form' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Index for versioning queries
formSchema.index({ title: 1, version: -1 });
formSchema.index({ isActive: 1 });

formSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to create a new version
formSchema.methods.createNewVersion = async function() {
  const newVersion = new this.constructor({
    title: this.title,
    description: this.description,
    fields: this.fields,
    version: this.version + 1,
    previousVersionId: this._id,
    isActive: true
  });
  
  // Mark current version as inactive
  this.isActive = false;
  await this.save();
  
  return await newVersion.save();
};

module.exports = mongoose.model('Form', formSchema);
