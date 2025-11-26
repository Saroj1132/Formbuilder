# Backend API Documentation

Complete API documentation for the Dynamic Form Builder backend.

## Quick Start

```bash
# Install dependencies
npm install

# Start server
npm start

# Development mode (auto-restart)
npm run dev

# Run tests
npm test

# Run tests with coverage
npm test -- --coverage
```

## Environment Configuration

Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/formbuilder
ADMIN_TOKEN=admin_secret_token_123
```

## API Endpoints

### Base URL
```
http://localhost:5000
```

### Health Check
```bash
GET /health

Response:
{
  "status": "ok",
  "timestamp": "2024-11-25T10:30:00.000Z"
}
```

---

##  Public Endpoints

### 1. List All Forms

```bash
GET /api/forms
```

**Response:**
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Contact Form",
    "description": "Get in touch with us",
    "createdAt": "2024-11-25T10:00:00.000Z"
  }
]
```

### 2. Get Specific Form

```bash
GET /api/forms/:id
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "title": "Contact Form",
  "description": "Get in touch",
  "version": 1,
  "isActive": true,
  "fields": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "label": "Full Name",
      "type": "text",
      "name": "fullname",
      "required": true,
      "order": 0,
      "validation": {
        "min": 2,
        "max": 100
      }
    },
    {
      "_id": "507f1f77bcf86cd799439013",
      "label": "Resume",
      "type": "file",
      "name": "resume",
      "required": true,
      "order": 1,
      "fileConfig": {
        "maxSize": 5242880,
        "allowedTypes": ["application/pdf"],
        "storageType": "local"
      }
    }
  ]
}
```

### 3. Submit Form

**Without Files (JSON):**
```bash
POST /api/submissions
Content-Type: application/json

{
  "formId": "507f1f77bcf86cd799439011",
  "answers": {
    "fullname": "John Doe",
    "email": "john@example.com"
  }
}
```

**With Files (FormData):**
```bash
POST /api/submissions
Content-Type: multipart/form-data

formId: 507f1f77bcf86cd799439011
answers: {"fullname":"John Doe","email":"john@example.com"}
resume: [File]
```

**Success Response:**
```json
{
  "message": "Form submitted successfully",
  "submissionId": "507f1f77bcf86cd799439014"
}
```

**Validation Error Response:**
```json
{
  "error": "Validation failed",
  "validationErrors": {
    "email": ["\"Email\" must be a valid email"],
    "resume": ["Resume is required"]
  }
}
```

---

## Admin Endpoints

All admin endpoints require `Authorization` header:
```
Authorization: admin_secret_token_123
```

### Forms Management

#### 1. Create Form

```bash
POST /api/admin/forms
Authorization: admin_secret_token_123
Content-Type: application/json

{
  "title": "Job Application",
  "description": "Apply for a position",
  "fields": [
    {
      "label": "Full Name",
      "type": "text",
      "name": "fullname",
      "required": true,
      "order": 0,
      "validation": {
        "min": 2,
        "max": 100
      }
    },
    {
      "label": "Resume",
      "type": "file",
      "name": "resume",
      "required": true,
      "order": 1,
      "fileConfig": {
        "maxSize": 5242880,
        "allowedTypes": ["application/pdf"],
        "storageType": "local"
      }
    }
  ]
}
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "title": "Job Application",
  "version": 1,
  "isActive": true,
  "fields": [...],
  "createdAt": "2024-11-25T10:00:00.000Z"
}
```

#### 2. Get All Forms

```bash
GET /api/admin/forms
GET /api/admin/forms?includeInactive=true
```

**Query Parameters:**
- `includeInactive` - Include inactive form versions (default: false)

#### 3. Get Form Version History

```bash
GET /api/admin/forms/:id/versions
```

**Response:**
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Contact Form",
    "version": 2,
    "isActive": true,
    "previousVersionId": "507f1f77bcf86cd799439010"
  },
  {
    "_id": "507f1f77bcf86cd799439010",
    "title": "Contact Form",
    "version": 1,
    "isActive": false
  }
]
```

#### 4. Update Form

**Regular Update (in-place):**
```bash
PUT /api/admin/forms/:id
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "Updated description",
  "fields": [...]
}
```

**Create New Version:**
```bash
PUT /api/admin/forms/:id?createVersion=true
Content-Type: application/json

{
  "title": "Updated Title",
  "fields": [...]
}
```

#### 5. Delete Form

```bash
DELETE /api/admin/forms/:id
```

**Response:**
```json
{
  "message": "Form and associated submissions deleted successfully"
}
```

### Fields Management

#### 1. Add Field to Form

```bash
POST /api/admin/forms/:id/fields
Content-Type: application/json

{
  "label": "Phone Number",
  "type": "text",
  "name": "phone",
  "required": false,
  "order": 2,
  "validation": {
    "regex": "^[0-9]{10}$"
  }
}
```

#### 2. Update Field

```bash
PUT /api/admin/forms/:formId/fields/:fieldId
Content-Type: application/json

{
  "label": "Updated Label",
  "required": true
}
```

#### 3. Delete Field

```bash
DELETE /api/admin/forms/:formId/fields/:fieldId
```

### Submissions Management

#### 1. Get All Submissions (Paginated)

```bash
GET /api/admin/submissions?page=1&limit=10
GET /api/admin/submissions?page=2&limit=20&startDate=2024-01-01&endDate=2024-12-31
GET /api/admin/submissions?formId=507f1f77bcf86cd799439011
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `startDate` - Filter by start date (ISO8601)
- `endDate` - Filter by end date (ISO8601)
- `formId` - Filter by specific form

**Response:**
```json
{
  "submissions": [
    {
      "_id": "507f1f77bcf86cd799439014",
      "formId": {
        "_id": "507f1f77bcf86cd799439011",
        "title": "Contact Form",
        "version": 1
      },
      "formVersion": 1,
      "answers": {
        "fullname": "John Doe",
        "email": "john@example.com"
      },
      "files": [
        {
          "fieldName": "resume",
          "originalName": "resume.pdf",
          "filename": "resume-1234567890-123456789.pdf",
          "path": "uploads/resume-1234567890-123456789.pdf",
          "mimetype": "application/pdf",
          "size": 245670
        }
      ],
      "submittedAt": "2024-11-25T10:30:00.000Z",
      "ip": "192.168.1.1"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "pages": 5
  }
}
```

#### 2. Get Form Submissions (Paginated)

```bash
GET /api/admin/forms/:id/submissions?page=1&limit=10
GET /api/admin/forms/:id/submissions?version=2
```

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `startDate` - Filter by start date
- `endDate` - Filter by end date
- `version` - Filter by form version


#### 3. Export All Submissions to CSV

```bash
GET /api/admin/submissions/export
GET /api/admin/submissions/export?startDate=2024-01-01&endDate=2024-12-31
GET /api/admin/submissions/export?formId=507f1f77bcf86cd799439011
```

**Query Parameters:**
- `startDate` - Filter by start date
- `endDate` - Filter by end date
- `formId` - Filter by specific form

**Response:**
CSV file download with headers:
```
Submission ID,Form Title,Form Version,Submitted At,IP Address,field1,field2,Files
```

#### 4. Export Form Submissions to CSV

```bash
GET /api/admin/forms/:id/submissions/export
GET /api/admin/forms/:id/submissions/export?version=2
GET /api/admin/forms/:id/submissions/export?startDate=2024-01-01
```

**Query Parameters:**
- `startDate` - Filter by start date
- `endDate` - Filter by end date
- `version` - Filter by form version

**Response:**
CSV file download with form-specific data.

---

## Field Types & Validation

### Text Field
```json
{
  "label": "Full Name",
  "type": "text",
  "name": "fullname",
  "required": true,
  "order": 0,
  "validation": {
    "min": 2,
    "max": 100,
    "regex": "^[A-Za-z ]+$"
  }
}
```

**Validation:**
- `min` - Minimum length
- `max` - Maximum length
- `regex` - Custom pattern

### Textarea Field
```json
{
  "label": "Message",
  "type": "textarea",
  "name": "message",
  "required": true,
  "order": 1,
  "validation": {
    "min": 10,
    "max": 1000
  }
}
```

### Number Field
```json
{
  "label": "Age",
  "type": "number",
  "name": "age",
  "required": true,
  "order": 2,
  "validation": {
    "min": 18,
    "max": 100
  }
}
```

**Validation:**
- `min` - Minimum value
- `max` - Maximum value

### Email Field
```json
{
  "label": "Email",
  "type": "email",
  "name": "email",
  "required": true,
  "order": 3
}
```

**Validation:** Automatic email format validation

### Date Field
```json
{
  "label": "Birth Date",
  "type": "date",
  "name": "birthdate",
  "required": true,
  "order": 4
}
```

**Validation:** ISO8601 date format

### Radio Field
```json
{
  "label": "Gender",
  "type": "radio",
  "name": "gender",
  "required": true,
  "options": ["Male", "Female", "Other"],
  "order": 5
}
```

### Select Field
```json
{
  "label": "Country",
  "type": "select",
  "name": "country",
  "required": true,
  "options": ["USA", "UK", "Canada", "Other"],
  "order": 6
}
```

### Checkbox Field
```json
{
  "label": "Interests",
  "type": "checkbox",
  "name": "interests",
  "required": false,
  "options": ["Sports", "Music", "Reading"],
  "order": 7
}
```

### File Upload Field
```json
{
  "label": "Resume",
  "type": "file",
  "name": "resume",
  "required": true,
  "order": 8,
  "fileConfig": {
    "maxSize": 5242880,
    "allowedTypes": ["application/pdf", "image/jpeg"],
    "storageType": "local"
  }
}
```

**File Config:**
- `maxSize` - Maximum file size in bytes (default: 5MB)
- `allowedTypes` - Array of allowed MIME types
- `storageType` - "local" or "base64"

---

##  Conditional Fields

Create fields that appear based on radio/select choices:

```json
{
  "label": "Employment Status",
  "type": "radio",
  "name": "status",
  "required": true,
  "options": ["Employed", "Unemployed", "Student"],
  "order": 0,
  "conditionalFields": [
    {
      "triggerValue": "Employed",
      "fields": [
        {
          "label": "Company Name",
          "type": "text",
          "name": "company",
          "required": true,
          "order": 1
        }
      ]
    },
    {
      "triggerValue": "Student",
      "fields": [
        {
          "label": "School Name",
          "type": "text",
          "name": "school",
          "required": true,
          "order": 1
        }
      ]
    }
  ]
}
```

---

## Authentication

Admin endpoints require token authentication:

```bash
Authorization: admin_secret_token_123
```

**Error Responses:**

**401 Unauthorized:**
```json
{
  "error": "No authorization token provided"
}
```

**403 Forbidden:**
```json
{
  "error": "Invalid admin token"
}
```

---

## ❌ Error Responses

### 400 Bad Request
```json
{
  "error": "Validation failed",
  "validationErrors": {
    "email": ["\"Email\" must be a valid email"],
    "age": ["\"Age\" must be greater than or equal to 18"]
  }
}
```

### 404 Not Found
```json
{
  "error": "Form not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Something went wrong!"
}
```

---

## 📊 Database Schemas

### Form Schema
```javascript
{
  title: String,
  description: String,
  version: Number,
  isActive: Boolean,
  previousVersionId: ObjectId,
  fields: [FieldSchema],
  createdAt: Date,
  updatedAt: Date
}
```

### Field Schema
```javascript
{
  label: String,
  type: String, // text, textarea, number, email, date, checkbox, radio, select, file
  name: String,
  required: Boolean,
  options: [String],
  validation: {
    min: Number,
    max: Number,
    regex: String
  },
  fileConfig: {
    maxSize: Number,
    allowedTypes: [String],
    storageType: String // local or base64
  },
  order: Number,
  conditionalFields: [{
    triggerValue: String,
    fields: [FieldSchema]
  }]
}
```

### Submission Schema
```javascript
{
  formId: ObjectId,
  formVersion: Number,
  formSnapshot: Object,
  answers: Map,
  files: [{
    fieldName: String,
    originalName: String,
    filename: String,
    path: String,
    mimetype: String,
    size: Number,
    base64Data: String
  }],
  submittedAt: Date,
  ip: String
}
```

---

##  Testing

### Run All Tests
```bash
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

### Test Files
- `__tests__/validators.test.js` - Joi validation tests
- `__tests__/api.test.js` - API integration tests

---

## 🔧 Dependencies

### Production
- **express** (^4.18.2) - Web framework
- **mongoose** (^7.5.0) - MongoDB ODM
- **joi** (^17.13.3) - Schema validation
- **multer** (^1.4.5-lts.1) - File upload handling
- **cors** (^2.8.5) - CORS middleware
- **helmet** (^7.0.0) - Security headers
- **json2csv** (^6.0.0-alpha.2) - CSV export
- **dotenv** (^16.0.3) - Environment variables
- **validator** (^13.9.0) - String sanitization
- **express-rate-limit** (^6.7.0) - Rate limiting
- **morgan** (^1.10.0) - HTTP logging
- **body-parser** (^1.20.2) - Request parsing

### Development
- **jest** (^29.7.0) - Testing framework
- **supertest** (^6.3.3) - HTTP testing
- **nodemon** (^3.0.1) - Auto-restart

---

## 📁 Project Structure

```
backend/
├── models/
│   ├── Form.js              # Form schema with versioning
│   └── Submission.js        # Submission schema with files
├── routes/
│   ├── admin.js             # Admin CRUD endpoints
│   ├── forms.js             # Public form endpoints
│   └── submissions.js       # Submission with file upload
├── middlewares/
│   ├── auth.js              # Token authentication
│   └── upload.js            # Multer configuration
├── utils/
│   └── validators.js        # Joi validation schemas
├── __tests__/
│   ├── validators.test.js   # Validator unit tests
│   └── api.test.js          # API integration tests
├── uploads/                 # Uploaded files directory
├── app.js                   # Main application
├── package.json
├── .env
├── .gitignore
├── jest.config.js
└── README.md
```
---
