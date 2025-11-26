const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Get allowed types from form field config (passed via req)
  const allowedTypes = req.allowedFileTypes || [];
  
  if (allowedTypes.length === 0 || allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`), false);
  }
};

// Create multer instance
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max, can be overridden per field
  },
  fileFilter: fileFilter
});

// Middleware to handle file uploads for form submissions
const handleFormFiles = (form) => {
  return (req, res, next) => {
    // Find file fields in the form
    const fileFields = form.fields.filter(f => f.type === 'file');
    
    if (fileFields.length === 0) {
      return next();
    }

    // Set allowed file types for validation
    req.allowedFileTypes = [];
    fileFields.forEach(field => {
      if (field.fileConfig && field.fileConfig.allowedTypes) {
        req.allowedFileTypes.push(...field.fileConfig.allowedTypes);
      }
    });

    // Create multer fields configuration
    const fields = fileFields.map(field => ({
      name: field.name,
      maxCount: 1
    }));

    upload.fields(fields)(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  };
};

// Convert uploaded files to base64 if needed
const convertToBase64 = (files) => {
  const base64Files = [];
  
  for (const fieldName in files) {
    files[fieldName].forEach(file => {
      const fileData = fs.readFileSync(file.path);
      const base64 = fileData.toString('base64');
      
      base64Files.push({
        fieldName: fieldName,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        base64Data: base64
      });
      
      // Delete the temporary file
      fs.unlinkSync(file.path);
    });
  }
  
  return base64Files;
};

module.exports = {
  upload,
  handleFormFiles,
  convertToBase64,
  uploadsDir
};
