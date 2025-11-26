const API_URL = 'http://localhost:5000/api';
let currentFormId = null; // For field management
let forms = [];

// Token management
function saveToken() {
    const token = document.getElementById('adminToken').value;
    localStorage.setItem('adminToken', token);
    alert('Token saved!');
    loadForms();
}

function getToken() {
    return localStorage.getItem('adminToken') || 'admin_secret_token_123';
}

// Tab management
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    if (tabName === 'forms') {
        document.getElementById('formsTab').classList.add('active');
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
        loadForms();
    } else if (tabName === 'submissions') {
        document.getElementById('submissionsTab').classList.add('active');
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
        loadSubmissions();
    }
}

// Forms management
async function loadForms() {
    try {
        const response = await fetch(`${API_URL}/admin/forms`, {
            headers: { 'Authorization': getToken() }
        });
        
        if (!response.ok) throw new Error('Failed to load forms');
        
        forms = await response.json();
        displayForms();
    } catch (error) {
        alert('Error loading forms: ' + error.message);
    }
}

function displayForms() {
    const formsList = document.getElementById('formsList');
    
    if (forms.length === 0) {
        formsList.innerHTML = '<p>No forms created yet.</p>';
        return;
    }
    
    formsList.innerHTML = forms.map(form => `
        <div class="form-card">
            <h3>${form.title}</h3>
            <p>${form.description || 'No description'}</p>
            <p><small>Fields: ${form.fields.length}</small></p>
            <button onclick="editForm('${form._id}')" class="btn-secondary">Edit</button>
            <button onclick="manageFields('${form._id}')" class="btn-secondary">Manage Fields</button>
            <button onclick="viewSubmissions('${form._id}')" class="btn-secondary">View Submissions</button>
            <button onclick="exportSubmissions('${form._id}')" class="btn-secondary">Export CSV</button>
            <button onclick="deleteForm('${form._id}')" class="btn-danger">Delete</button>
        </div>
    `).join('');
}

function showCreateForm() {
    document.getElementById('formModalTitle').textContent = 'Create Form';
    document.getElementById('formId').value = '';
    document.getElementById('formTitle').value = '';
    document.getElementById('formDescription').value = '';
    document.getElementById('formModal').classList.add('active');
}

function closeFormModal() {
    document.getElementById('formModal').classList.remove('active');
}

async function editForm(formId) {
    const form = forms.find(f => f._id === formId);
    if (!form) return;
    
    document.getElementById('formModalTitle').textContent = 'Edit Form';
    document.getElementById('formId').value = form._id;
    document.getElementById('formTitle').value = form.title;
    document.getElementById('formDescription').value = form.description || '';
    document.getElementById('formModal').classList.add('active');
}

document.getElementById('formForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formId = document.getElementById('formId').value;
    const title = document.getElementById('formTitle').value;
    const description = document.getElementById('formDescription').value;
    
    const method = formId ? 'PUT' : 'POST';
    const url = formId ? `${API_URL}/admin/forms/${formId}` : `${API_URL}/admin/forms`;
    
    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': getToken()
            },
            body: JSON.stringify({ title, description })
        });
        
        if (!response.ok) throw new Error('Failed to save form');
        
        closeFormModal();
        loadForms();
        alert('Form saved successfully!');
    } catch (error) {
        alert('Error saving form: ' + error.message);
    }
});

async function deleteForm(formId) {
    if (!confirm('Are you sure you want to delete this form?')) return;
    
    try {
        const response = await fetch(`${API_URL}/admin/forms/${formId}`, {
            method: 'DELETE',
            headers: { 'Authorization': getToken() }
        });
        
        if (!response.ok) throw new Error('Failed to delete form');
        
        loadForms();
        alert('Form deleted successfully!');
    } catch (error) {
        alert('Error deleting form: ' + error.message);
    }
}

// Field management
function manageFields(formId) {
    currentFormId = formId;
    const form = forms.find(f => f._id === formId);
    
    document.getElementById('fieldModal').classList.add('active');
    displayFields(form.fields);
}

function closeFieldModal() {
    document.getElementById('fieldModal').classList.remove('active');
    currentFormId = null;
}

function displayFields(fields) {
    const fieldsList = document.getElementById('fieldsList');
    
    if (!fields || fields.length === 0) {
        fieldsList.innerHTML = '<p>No fields added yet.</p>';
        return;
    }
    
    // Sort fields by order
    const sortedFields = [...fields].sort((a, b) => a.order - b.order);
    
    fieldsList.innerHTML = '<h3>Current Fields: <small style="color: #7f8c8d;">(Drag to reorder)</small></h3>' + 
        '<div id="fieldsContainer">' +
        sortedFields.map((field, index) => {
            let details = `
                <div class="field-item" draggable="true" data-field-name="${field.name}" data-field-index="${index}">
                    <div class="drag-handle">⋮⋮</div>
                    <div class="field-content">
                        <strong>${field.label}</strong> (${field.type}) - ${field.name}
                        ${field.required ? '<span style="color: red;">*</span>' : ''}
                        <br><small>Order: ${field.order}</small>
            `;
            
            if (field.options) {
                details += `<br><small>Options: ${field.options.join(', ')}</small>`;
            }
            
            if (field.fileConfig) {
                details += `<br><small>Max Size: ${(field.fileConfig.maxSize / 1024 / 1024).toFixed(2)} MB</small>`;
                details += `<br><small>Storage: ${field.fileConfig.storageType}</small>`;
                if (field.fileConfig.allowedTypes) {
                    details += `<br><small>Allowed: ${field.fileConfig.allowedTypes.join(', ')}</small>`;
                }
            }
            
            details += '</div></div>';
            return details;
        }).join('') + '</div>';
    
    // Add drag and drop event listeners
    initDragAndDrop();
}

let draggedElement = null;

function initDragAndDrop() {
    const fieldItems = document.querySelectorAll('.field-item[draggable="true"]');
    
    fieldItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', handleDrop);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragenter', handleDragEnter);
        item.addEventListener('dragleave', handleDragLeave);
    });
}

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    if (this !== draggedElement) {
        this.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }
    
    if (draggedElement !== this) {
        // Get the container
        const container = document.getElementById('fieldsContainer');
        const allItems = [...container.querySelectorAll('.field-item')];
        
        const draggedIndex = allItems.indexOf(draggedElement);
        const targetIndex = allItems.indexOf(this);
        
        // Reorder in DOM
        if (draggedIndex < targetIndex) {
            this.parentNode.insertBefore(draggedElement, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggedElement, this);
        }
        
        // Update field order on server
        updateFieldOrder();
    }
    
    this.classList.remove('drag-over');
    return false;
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    
    // Remove all drag-over classes
    document.querySelectorAll('.field-item').forEach(item => {
        item.classList.remove('drag-over');
    });
}

async function updateFieldOrder() {
    const container = document.getElementById('fieldsContainer');
    const fieldItems = container.querySelectorAll('.field-item');
    
    // Create array of field names in new order
    const newOrder = Array.from(fieldItems).map((item, index) => ({
        name: item.dataset.fieldName,
        order: index
    }));
    
    try {
        const response = await fetch(`${API_URL}/admin/forms/${currentFormId}/fields/reorder`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': getToken()
            },
            body: JSON.stringify({ fields: newOrder })
        });
        
        if (!response.ok) {
            throw new Error('Failed to update field order');
        }
        
        const updatedForm = await response.json();
        
        // Update forms array
        const formIndex = forms.findIndex(f => f._id === currentFormId);
        if (formIndex !== -1) {
            forms[formIndex] = updatedForm;
        }
        
        // Refresh display to show updated order numbers
        displayFields(updatedForm.fields);
        
    } catch (error) {
        alert('Error updating field order: ' + error.message);
        // Reload to restore original order
        const form = forms.find(f => f._id === currentFormId);
        if (form) {
            displayFields(form.fields);
        }
    }
}

function handleFieldTypeChange() {
    const type = document.getElementById('fieldType').value;
    const optionsGroup = document.getElementById('optionsGroup');
    const fileConfigGroup = document.getElementById('fileConfigGroup');
    const validationGroup = document.getElementById('validationGroup');
    
    // Show/hide options for select, radio, checkbox
    if (type === 'select' || type === 'radio' || type === 'checkbox') {
        optionsGroup.style.display = 'block';
    } else {
        optionsGroup.style.display = 'none';
    }
    
    // Show/hide file configuration for file type
    if (type === 'file') {
        fileConfigGroup.style.display = 'block';
        validationGroup.style.display = 'none'; // Hide validation for file fields
    } else {
        fileConfigGroup.style.display = 'none';
        validationGroup.style.display = 'block';
    }
}

document.getElementById('fieldForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const field = {
        label: document.getElementById('fieldLabel').value,
        name: document.getElementById('fieldName').value,
        type: document.getElementById('fieldType').value,
        required: document.getElementById('fieldRequired').checked,
        order: parseInt(document.getElementById('fieldOrder').value)
    };
    
    const optionsValue = document.getElementById('fieldOptions').value;
    if (optionsValue) {
        field.options = optionsValue.split(',').map(o => o.trim());
    }
    
    // Add file configuration if file type
    if (field.type === 'file') {
        const maxSize = document.getElementById('fileMaxSize').value;
        const allowedTypes = document.getElementById('fileAllowedTypes').value;
        const storageType = document.getElementById('fileStorageType').value;
        
        field.fileConfig = {
            maxSize: maxSize ? parseInt(maxSize) : 5242880,
            storageType: storageType || 'local'
        };
        
        if (allowedTypes) {
            field.fileConfig.allowedTypes = allowedTypes.split(',').map(t => t.trim());
        }
    } else {
        // Add validation for non-file fields
        const min = document.getElementById('fieldMin').value;
        const max = document.getElementById('fieldMax').value;
        const regex = document.getElementById('fieldRegex').value;
        
        if (min || max || regex) {
            field.validation = {};
            if (min) field.validation.min = parseFloat(min);
            if (max) field.validation.max = parseFloat(max);
            if (regex) field.validation.regex = regex;
        }
    }
    
    try {
        const response = await fetch(`${API_URL}/admin/forms/${currentFormId}/fields`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': getToken()
            },
            body: JSON.stringify(field)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to add field');
        }
        
        const updatedForm = await response.json();
        
        // Reset form
        document.getElementById('fieldForm').reset();
        document.getElementById('fieldOrder').value = updatedForm.fields.length;
        
        // Update display
        displayFields(updatedForm.fields);
        
        // Update forms array
        const formIndex = forms.findIndex(f => f._id === currentFormId);
        if (formIndex !== -1) {
            forms[formIndex] = updatedForm;
        }
        
        alert('Field added successfully!');
    } catch (error) {
        alert('Error adding field: ' + error.message);
    }
});

// Submissions
let currentSubmissionsPage = 1;
let currentSubmissionsFormId = null;

async function loadSubmissions(page = 1) {
    try {
        currentSubmissionsPage = page;
        const response = await fetch(`${API_URL}/admin/submissions?page=${page}&limit=10`, {
            headers: { 'Authorization': getToken() }
        });
        
        if (!response.ok) throw new Error('Failed to load submissions');
        
        const data = await response.json();
        displaySubmissions(data.submissions, data.pagination);
    } catch (error) {
        alert('Error loading submissions: ' + error.message);
    }
}

async function viewSubmissions(formId, page = 1) {
    try {
        currentSubmissionsFormId = formId;
        currentSubmissionsPage = page;
        const response = await fetch(`${API_URL}/admin/forms/${formId}/submissions?page=${page}&limit=10`, {
            headers: { 'Authorization': getToken() }
        });
        
        if (!response.ok) throw new Error('Failed to load submissions');
        
        const data = await response.json();
        showTab('submissions');
        displaySubmissions(data.submissions, data.pagination, formId);
    } catch (error) {
        alert('Error loading submissions: ' + error.message);
    }
}

function displaySubmissions(submissions, pagination, formId = null) {
    const submissionsList = document.getElementById('submissionsList');
    
    if (!submissions || submissions.length === 0) {
        submissionsList.innerHTML = '<p>No submissions yet.</p>';
        return;
    }
    
    let html = submissions.map(sub => {
        const answers = Object.entries(sub.answers || {}).map(([key, value]) => 
            `<p><strong>${key}:</strong> ${Array.isArray(value) ? value.join(', ') : value}</p>`
        ).join('');
        
        // Display file information if present
        let filesHtml = '';
        if (sub.files && sub.files.length > 0) {
            filesHtml = '<div style="margin-top: 15px;"><strong>Uploaded Files:</strong><div class="files-grid">';
            sub.files.forEach(file => {
                const fileUrl = file.path ? `${API_URL.replace('/api', '')}/${file.path}` : null;
                const isImage = file.mimetype && file.mimetype.startsWith('image/');
                const isPDF = file.mimetype === 'application/pdf';
                const isDoc = file.mimetype && (file.mimetype.includes('word') || file.mimetype.includes('document'));
                const isExcel = file.mimetype && (file.mimetype.includes('excel') || file.mimetype.includes('spreadsheet'));
                
                filesHtml += '<div class="file-item">';
                
                if (isImage && fileUrl) {
                    // Show image preview
                    filesHtml += `
                        <div class="file-preview image-preview">
                            <a href="${fileUrl}" target="_blank">
                                <img src="${fileUrl}" alt="${file.originalName}" />
                            </a>
                        </div>
                    `;
                } else if (isPDF) {
                    // Show PDF icon
                    filesHtml += `
                        <div class="file-preview file-icon pdf-icon">
                            <a href="${fileUrl}" target="_blank">
                                <span class="file-icon-text">PDF</span>
                            </a>
                        </div>
                    `;
                } else if (isDoc) {
                    // Show DOC icon
                    filesHtml += `
                        <div class="file-preview file-icon doc-icon">
                            <a href="${fileUrl}" target="_blank">
                                <span class="file-icon-text">DOC</span>
                            </a>
                        </div>
                    `;
                } else if (isExcel) {
                    // Show Excel icon
                    filesHtml += `
                        <div class="file-preview file-icon excel-icon">
                            <a href="${fileUrl}" target="_blank">
                                <span class="file-icon-text">XLS</span>
                            </a>
                        </div>
                    `;
                } else {
                    // Show generic file icon
                    filesHtml += `
                        <div class="file-preview file-icon generic-icon">
                            <a href="${fileUrl || '#'}" target="_blank">
                                <span class="file-icon-text">FILE</span>
                            </a>
                        </div>
                    `;
                }
                
                filesHtml += `
                    <div class="file-info">
                        <div class="file-name" title="${file.originalName}">${file.originalName}</div>
                        <div class="file-size">${(file.size / 1024).toFixed(2)} KB</div>
                        ${file.base64Data ? '<div class="file-storage">Base64</div>' : ''}
                        ${fileUrl ? `<a href="${fileUrl}" download class="file-download">Download</a>` : ''}
                    </div>
                `;
                
                filesHtml += '</div>';
            });
            filesHtml += '</div></div>';
        }
        
        return `
            <div class="submission-card">
                <h4>Submission ID: ${sub._id}</h4>
                <p><small>Submitted: ${new Date(sub.submittedAt).toLocaleString()}</small></p>
                ${sub.formVersion ? `<p><small>Form Version: ${sub.formVersion}</small></p>` : ''}
                ${sub.ip ? `<p><small>IP: ${sub.ip}</small></p>` : ''}
                <div class="submission-data">
                    ${answers}
                    ${filesHtml}
                </div>
            </div>
        `;
    }).join('');
    
    // Add pagination controls
    if (pagination && pagination.pages > 1) {
        html += '<div class="pagination">';
        
        // Previous button
        if (pagination.page > 1) {
            html += `<button onclick="${formId ? `viewSubmissions('${formId}', ${pagination.page - 1})` : `loadSubmissions(${pagination.page - 1})`}" class="btn-secondary">← Previous</button>`;
        }
        
        // Page info
        html += `<span style="margin: 0 15px;">Page ${pagination.page} of ${pagination.pages} (${pagination.total} total)</span>`;
        
        // Next button
        if (pagination.page < pagination.pages) {
            html += `<button onclick="${formId ? `viewSubmissions('${formId}', ${pagination.page + 1})` : `loadSubmissions(${pagination.page + 1})`}" class="btn-secondary">Next →</button>`;
        }
        
        html += '</div>';
    }
    
    submissionsList.innerHTML = html;
}

async function exportSubmissions(formId = null) {
    try {
        let url = formId 
            ? `${API_URL}/admin/forms/${formId}/submissions/export`
            : `${API_URL}/admin/submissions/export`;
        
        const response = await fetch(url, {
            headers: { 'Authorization': getToken() }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to export submissions');
        }
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `submissions-${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
        document.body.removeChild(a);
        
        alert('Submissions exported successfully!');
    } catch (error) {
        alert('Error exporting submissions: ' + error.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const savedToken = getToken();
    if (savedToken) {
        document.getElementById('adminToken').value = savedToken;
    }
    loadForms();
});
