const request = require('supertest');
const mongoose = require('mongoose');
const Form = require('../models/Form');
const Submission = require('../models/Submission');

// Don't import app here to avoid auto-connection
let app;

// Mock MongoDB connection for tests
beforeAll(async () => {
  // Close any existing connections
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  
  const mongoUri = process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/formbuilder_test';
  await mongoose.connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
  
  // Now require app after connection is established
  app = require('../app');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

beforeEach(async () => {
  await Form.deleteMany({});
  await Submission.deleteMany({});
});

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin_secret_token_123';

describe('API Endpoints', () => {
  describe('Public Endpoints', () => {
    test('GET /health should return OK', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
    });

    test('GET /api/forms should return empty array initially', async () => {
      const response = await request(app).get('/api/forms');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });
  });

  describe('Admin Endpoints - Forms', () => {
    test('POST /api/admin/forms should create a form', async () => {
      const formData = {
        title: 'Test Form',
        description: 'Test Description',
        fields: []
      };

      const response = await request(app)
        .post('/api/admin/forms')
        .set('Authorization', ADMIN_TOKEN)
        .send(formData);

      expect(response.status).toBe(201);
      expect(response.body.title).toBe('Test Form');
      expect(response.body.version).toBe(1);
    });

    test('POST /api/admin/forms should reject without auth', async () => {
      const formData = {
        title: 'Test Form',
        fields: []
      };

      const response = await request(app)
        .post('/api/admin/forms')
        .send(formData);

      expect(response.status).toBe(401);
    });

    test('GET /api/admin/forms should return forms', async () => {
      await Form.create({
        title: 'Test Form',
        description: 'Test',
        fields: []
      });

      const response = await request(app)
        .get('/api/admin/forms')
        .set('Authorization', ADMIN_TOKEN);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
    });

    test('PUT /api/admin/forms/:id should update form', async () => {
      const form = await Form.create({
        title: 'Original Title',
        fields: []
      });

      const response = await request(app)
        .put(`/api/admin/forms/${form._id}`)
        .set('Authorization', ADMIN_TOKEN)
        .send({
          title: 'Updated Title',
          fields: []
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Title');
    });

    test('DELETE /api/admin/forms/:id should delete form', async () => {
      const form = await Form.create({
        title: 'Test Form',
        fields: []
      });

      const response = await request(app)
        .delete(`/api/admin/forms/${form._id}`)
        .set('Authorization', ADMIN_TOKEN);

      expect(response.status).toBe(200);

      const deletedForm = await Form.findById(form._id);
      expect(deletedForm).toBeNull();
    });
  });

  describe('Form Versioning', () => {
    test('should create new version when createVersion=true', async () => {
      const form = await Form.create({
        title: 'Test Form',
        description: 'Version 1',
        fields: [],
        version: 1
      });

      const response = await request(app)
        .put(`/api/admin/forms/${form._id}?createVersion=true`)
        .set('Authorization', ADMIN_TOKEN)
        .send({
          title: 'Test Form',
          description: 'Version 2',
          fields: []
        });

      expect(response.status).toBe(200);
      expect(response.body.version).toBe(2);
      expect(response.body.previousVersionId).toBe(form._id.toString());

      // Check old version is inactive
      const oldForm = await Form.findById(form._id);
      expect(oldForm.isActive).toBe(false);
    });
  });

  describe('Submissions with Pagination', () => {
    test('GET /api/admin/submissions should support pagination', async () => {
      const form = await Form.create({
        title: 'Test Form',
        fields: []
      });

      // Create multiple submissions
      for (let i = 0; i < 15; i++) {
        await Submission.create({
          formId: form._id,
          formVersion: 1,
          answers: { test: `value${i}` }
        });
      }

      const response = await request(app)
        .get('/api/admin/submissions?page=1&limit=10')
        .set('Authorization', ADMIN_TOKEN);

      expect(response.status).toBe(200);
      expect(response.body.submissions.length).toBe(10);
      expect(response.body.pagination.total).toBe(15);
      expect(response.body.pagination.pages).toBe(2);
    });
  });
});
