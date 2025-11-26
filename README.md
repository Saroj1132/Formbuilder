# Dynamic Form Builder - Complete System

A full-stack dynamic form builder with advanced features including file uploads, form versioning, pagination, and comprehensive testing.

## 🚀 Features

### Admin Features
- ✅ Create, edit, and delete forms
- ✅ 9 field types: text, textarea, number, email, date, checkbox, radio, select, file upload
- ✅ Field validation (required, min/max, regex)
- ✅ Conditional/nested fields based on radio or select choices
- ✅ File upload support with local storage or base64 encoding
- ✅ Form versioning - Track changes and maintain submission history
- ✅ Pagination & filtering for submissions
- ✅ Beautiful file display with image previews and file type icons
- ✅ Token-based authentication

### Public Features
- ✅ Browse available forms
- ✅ Dynamic form rendering
- ✅ Real-time conditional field display
- ✅ File upload with drag-and-drop support
- ✅ Client and server-side validation
- ✅ User-friendly error messages
- ✅ Success confirmation

### Technical Features
- ✅ RESTful API with Express.js
- ✅ MongoDB for data persistence
- ✅ Joi validation for robust data validation
- ✅ Multer for file upload handling
- ✅ Input sanitization (XSS prevention)
- ✅ Rate limiting (100 requests per 15 minutes)
- ✅ CORS support
- ✅ Security headers with Helmet.js
- ✅ Form versioning system
- ✅ Pagination & filtering
- ✅ Unit & integration tests with Jest

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or remote)
- Modern web browser

## 🛠️ Installation & Setup

### 1. Install Backend Dependencies

```bash
cd form/backend
npm install
```

### 2. Configure Environment

The `.env` file is pre-configured with defaults:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/formbuilder
ADMIN_TOKEN=admin_secret_token_123
```

Modify as needed for your environment.

### 3. Start the Backend Server

```bash
cd form/backend
npm start
```

Expected output:
```
Server running on port 5000
MongoDB connected successfully
```

### 4. Create Sample Form (Optional)

```bash
cd form/backend
node create-sample-form.js
```

This creates a complete form with multiple field types including file upload.

### 5. Open the User Interfaces

**Admin Panel:**
- Open `form/admin-ui/index.html` in your browser
- Enter admin token: `admin_secret_token_123`
- Click "Save Token"

**Public Forms:**
- Open `form/public-ui/index.html` in your browser
- Browse and submit forms

## Usage Guide

### Creating Forms

1. **Open Admin Panel** (`admin-ui/index.html`)
2. **Enter Admin Token** and save
3. **Click "Create New Form"**
4. **Fill in details:**
   - Title: "Job Application"
   - Description: "Apply for a position"
5. **Export to CSV:**
   - Click "Export All to CSV" for all submissions
   - Click "Export CSV" on individual forms
6. **Click "Save Form"**

### Adding Fields

1. **Click "Manage Fields"** on your form
2. **Fill in field details:**

**Text Field:**
```
Label: Full Name
Name: fullname
Type: text
Required: ✓
Order: 0
Min: 2
Max: 100
```

**Email Field:**
```
Label: Email Address
Name: email
Type: email
Required: ✓
Order: 1
```

**File Upload Field:**
```
Label: Resume
Name: resume
Type: file
Required: ✓
Order: 2
Max File Size: 5242880 (5MB)
Allowed Types: application/pdf
Storage Type: Local Storage
```

**Radio with Conditional Fields:**
```
Label: Employment Status
Name: status
Type: radio
Options: Employed, Unemployed, Student
Required: ✓
Order: 3
```

3. **Click "Add Field"**

### Viewing Submissions

1. **Go to "Submissions" tab** in admin panel
2. **View all submissions** with pagination
3. **See uploaded files** with previews and download links
4. **Filter by:**
   - Date range
   - Form ID
   - Form version

## 🔧 API Documentation

### Public Endpoints

```bash
# List all forms
GET /api/forms

# Get specific form
GET /api/forms/:id

# Submit form (supports multipart/form-data for files)
POST /api/submissions
```

### Admin Endpoints

All require `Authorization` header with admin token.

**Forms:**
```bash
# Create form
POST /api/admin/forms

# Get all forms
GET /api/admin/forms?includeInactive=true

# Get form versions
GET /api/admin/forms/:id/versions

# Update form (with versioning)
PUT /api/admin/forms/:id?createVersion=true

# Export all submissions to CSV
GET /api/admin/submissions/export?startDate=2024-01-01

# Export form submissions to CSV
GET /api/admin/forms/:id/submissions/export?version=2

# Delete form
DELETE /api/admin/forms/:id
```

**Fields:**
```bash
# Add field
POST /api/admin/forms/:id/fields

# Update field
PUT /api/admin/forms/:formId/fields/:fieldId

# Delete field
DELETE /api/admin/forms/:formId/fields/:fieldId
```

**Submissions:**
```bash
# Get submissions with pagination
GET /api/admin/submissions?page=1&limit=10&startDate=2024-01-01

# Get form submissions
GET /api/admin/forms/:id/submissions?page=1&limit=10&version=2
```

## 📝 Field Types

| Type | Description | Validation |
|------|-------------|------------|
| text | Single-line text | min/max length, regex |
| textarea | Multi-line text | min/max length, regex |
| number | Numeric input | min/max value |
| email | Email address | Email format |
| date | Date picker | ISO8601 format |
| checkbox | Multiple selection | Valid options |
| radio | Single selection | Valid options |
| select | Dropdown | Valid options |
| file | File upload | Size, type, storage |

## 📤 File Upload Configuration

### Local Storage
```javascript
{
  maxSize: 5242880,        // 5MB
  allowedTypes: ["application/pdf", "image/jpeg"],
  storageType: "local"     // Files in uploads/ directory
}
```

### Base64 Storage
```javascript
{
  maxSize: 1048576,        // 1MB (recommended for base64)
  allowedTypes: ["image/jpeg", "image/png"],
  storageType: "base64"    // Stored in MongoDB
}
```

## 🔄 Form Versioning

### Creating New Version
```bash
PUT /api/admin/forms/:id?createVersion=true
```

Benefits:
- Submissions reference correct form structure
- Historical data integrity
- Easy rollback
- Full audit trail

### Version History
```bash
GET /api/admin/forms/:id/versions
```

## 📊 Pagination & Filtering

### Query Parameters
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `startDate` - Filter start date
- `endDate` - Filter end date
- `formId` - Filter by form
- `version` - Filter by version

### Example
```bash
GET /api/admin/submissions?page=2&limit=20&startDate=2024-01-01&formId=123
```

## 🧪 Testing

### Run Tests
```bash
cd form/backend
npm test
```

### Run with Coverage
```bash
npm test -- --coverage
```

### Watch Mode
```bash
npm run test:watch
```

### Test Coverage
- ✅ Joi validators (13 tests)
- ✅ API endpoints
- ✅ Form versioning
- ✅ Pagination logic
- ✅ File upload handling

## 🔒 Security

- Joi Validation - Schema-based input validation
- Helmet.js - Security headers
- CORS - Cross-origin resource sharing
- Rate Limiting - 100 requests per 15 minutes
- Input Sanitization - XSS prevention
- Token Authentication - Admin endpoints protected
- File Validation - Size and type checking
- MongoDB Injection Prevention - Mongoose schema validation

## 📁 Project Structure

```
form/
├── backend/
│   ├── models/
│   │   ├── Form.js              # Form schema with versioning
│   │   └── Submission.js        # Submission schema with files
│   ├── routes/
│   │   ├── admin.js             # Admin endpoints
│   │   ├── forms.js             # Public form endpoints
│   │   └── submissions.js       # Submission with file upload
│   ├── middlewares/
│   │   ├── auth.js              # Token authentication
│   │   └── upload.js            # Multer configuration
│   ├── utils/
│   │   └── validators.js        # Joi validation schemas
│   ├── __tests__/
│   │   ├── validators.test.js   # Validator tests
│   │   └── api.test.js          # API integration tests
│   ├── uploads/                 # Uploaded files directory
│   ├── app.js                   # Main application
│   ├── package.json
│   ├── .env
│   └── README.md
├── admin-ui/
│   ├── index.html               # Admin panel
│   ├── admin.js                 # Admin logic
│   └── styles.css               # Admin styles
├── public-ui/
│   ├── index.html               # Public form interface
│   ├── public.js                # Form rendering & submission
│   └── styles.css               # Public styles
├── FEATURES.md                  # Detailed feature documentation
├── CHANGELOG.md                 # Version history
└── README.md                    # This file
```
## 🎯 Example Use Cases

### Job Application Form
- Text fields for personal info
- Email validation
- File upload for resume (PDF only)
- Radio buttons for employment status
- Conditional fields based on status

### Event Registration
- Text fields for attendee info
- Date picker for event date
- Checkbox for meal preferences
- File upload for ID proof
- Number field for guests

### Customer Feedback
- Text field for name
- Email for contact
- Radio for satisfaction level
- Conditional textarea for complaints
- File upload for screenshots

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please read the documentation and test your changes.

## 💡 Support

For issues and questions:
1. Check troubleshooting section
2. Review API documentation
3. Check browser console (F12)
4. Check backend terminal logs

---

**Built with:** Node.js, Express, MongoDB, Joi, Multer, Jest

