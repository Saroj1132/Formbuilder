const API_URL = 'http://localhost:5000/api';
let currentForm = null;
let conditionalFieldsMap = {};

// Load available forms
async function loadForms() {
    const formsList = document.getElementById('formsList');
    
    try {
        console.log('Fetching forms from:', `${API_URL}/forms`);
        const response = await fetch(`${API_URL}/forms`);
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`Failed to load forms: ${response.status} ${response.statusText}`);
        }
        
        const forms = await response.json();
        console.log('Forms loaded:', forms);
        displayFormsList(forms);
    } catch (error) {
        console.error('Error loading forms:', error);
        formsList.innerHTML = `
            <div style="background: white; padding: 20px; border-radius: 8px; text-align: center;">
                <h3 style="color: #e74c3c;">Error Loading Forms</h3>
                <p>${error.message}</p>
                <p style="font-size: 14px; color: #7f8c8d;">
                    Make sure the backend server is running on http://localhost:5000
                </p>
                <button onclick="loadForms()" class="btn-primary" style="margin-top: 15px;">
                    Retry
                </button>
            </div>
        `;
    }
}

function displayFormsList(forms) {
    const formsList = document.getElementById('formsList');
    
    if (forms.length === 0) {
        formsList.innerHTML = '<p style="color: white; text-align: center;">No forms available.</p>';
        return;
    }
    
    formsList.innerHTML = forms.map(form => `
        <div class="form-list-item" onclick="loadForm('${form._id}')">
            <h3>${form.title}</h3>
            <p>${form.description || 'Click to fill out this form'}</p>
        </div>
    `).join('');
}

// Load specific form
async function loadForm(formId) {
    try {
        const response = await fetch(`${API_URL}/forms/${formId}`);
        if (!response.ok) throw new Error('Failed to load form');
        
        currentForm = await response.json();
        displayForm(currentForm);
    } catch (error) {
        alert('Error loading form: ' + error.message);
    }
}

function displayForm(form) {
    document.getElementById('formsList').style.display = 'none';
    document.getElementById('formContainer').style.display = 'block';
    
    // Sort fields by order
    const sortedFields = [...form.fields].sort((a, b) => a.order - b.order);
    
    const formHTML = `
        <h2 class="form-title">${form.title}</h2>
        <p class="form-description">${form.description || ''}</p>
        <form id="dynamicForm">
            ${sortedFields.map(field => renderField(field)).join('')}
            <button type="submit" class="btn-primary">Submit</button>
        </form>
    `;
    
    document.getElementById('formContent').innerHTML = formHTML;
    
    // Add event listeners for conditional fields
    sortedFields.forEach(field => {
        if (field.conditionalFields && field.conditionalFields.length > 0) {
            const element = document.getElementById(field.name);
            if (element) {
                element.addEventListener('change', (e) => handleConditionalFields(field, e.target.value));
                if (field.type === 'radio') {
                    document.querySelectorAll(`input[name="${field.name}"]`).forEach(radio => {
                        radio.addEventListener('change', (e) => handleConditionalFields(field, e.target.value));
                    });
                }
            }
        }
    });
    
    document.getElementById('dynamicForm').addEventListener('submit', handleSubmit);
}

function renderField(field, isConditional = false) {
    const required = field.required ? '<span class="required">*</span>' : '';
    const containerClass = isConditional ? 'conditional-field' : 'form-group';
    
    let fieldHTML = '';
    
    switch (field.type) {
        case 'text':
        case 'email':
        case 'number':
        case 'date':
            fieldHTML = `
                <div class="${containerClass}" id="group-${field.name}">
                    <label>${field.label} ${required}</label>
                    <input type="${field.type}" 
                           id="${field.name}" 
                           name="${field.name}" 
                           ${field.required ? 'required' : ''}>
                    <div class="error-message" id="error-${field.name}"></div>
                </div>
            `;
            break;
            
        case 'textarea':
            fieldHTML = `
                <div class="${containerClass}" id="group-${field.name}">
                    <label>${field.label} ${required}</label>
                    <textarea id="${field.name}" 
                              name="${field.name}" 
                              ${field.required ? 'required' : ''}></textarea>
                    <div class="error-message" id="error-${field.name}"></div>
                </div>
            `;
            break;
            
        case 'select':
            fieldHTML = `
                <div class="${containerClass}" id="group-${field.name}">
                    <label>${field.label} ${required}</label>
                    <select id="${field.name}" 
                            name="${field.name}" 
                            ${field.required ? 'required' : ''}>
                        <option value="">-- Select --</option>
                        ${field.options.map(opt => `<option value="${opt}">${opt}</option>`).join('')}
                    </select>
                    <div class="error-message" id="error-${field.name}"></div>
                    <div id="conditional-${field.name}"></div>
                </div>
            `;
            break;
            
        case 'radio':
            fieldHTML = `
                <div class="${containerClass}" id="group-${field.name}">
                    <label>${field.label} ${required}</label>
                    <div class="radio-group">
                        ${field.options.map(opt => `
                            <label>
                                <input type="radio" 
                                       name="${field.name}" 
                                       value="${opt}" 
                                       ${field.required ? 'required' : ''}>
                                ${opt}
                            </label>
                        `).join('')}
                    </div>
                    <div class="error-message" id="error-${field.name}"></div>
                    <div id="conditional-${field.name}"></div>
                </div>
            `;
            break;
            
        case 'checkbox':
            fieldHTML = `
                <div class="${containerClass}" id="group-${field.name}">
                    <label>${field.label} ${required}</label>
                    <div class="checkbox-group">
                        ${field.options.map(opt => `
                            <label>
                                <input type="checkbox" 
                                       name="${field.name}" 
                                       value="${opt}">
                                ${opt}
                            </label>
                        `).join('')}
                    </div>
                    <div class="error-message" id="error-${field.name}"></div>
                </div>
            `;
            break;
            
        case 'file':
            const maxSize = field.fileConfig?.maxSize || 5242880;
            const maxSizeMB = (maxSize / 1024 / 1024).toFixed(2);
            const acceptTypes = field.fileConfig?.allowedTypes?.join(',') || '*';
            
            fieldHTML = `
                <div class="${containerClass}" id="group-${field.name}">
                    <label>${field.label} ${required}</label>
                    <input type="file" 
                           id="${field.name}" 
                           name="${field.name}" 
                           accept="${acceptTypes}"
                           ${field.required ? 'required' : ''}>
                    <small style="display: block; margin-top: 5px; color: #7f8c8d;">
                        Max size: ${maxSizeMB} MB
                        ${field.fileConfig?.allowedTypes ? ` | Allowed: ${field.fileConfig.allowedTypes.join(', ')}` : ''}
                    </small>
                    <div class="error-message" id="error-${field.name}"></div>
                </div>
            `;
            break;
    }
    
    return fieldHTML;
}

function handleConditionalFields(field, selectedValue) {
    const conditionalContainer = document.getElementById(`conditional-${field.name}`);
    if (!conditionalContainer) return;
    
    // Clear previous conditional fields
    conditionalContainer.innerHTML = '';
    
    // Find matching conditional fields
    const conditional = field.conditionalFields.find(c => c.triggerValue === selectedValue);
    
    if (conditional && conditional.fields) {
        conditional.fields.forEach(nestedField => {
            conditionalContainer.innerHTML += renderField(nestedField, true);
        });
    }
}

async function handleSubmit(e) {
    e.preventDefault();
    
    // Clear previous errors
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    
    const formElement = e.target;
    const hasFileFields = currentForm.fields.some(f => f.type === 'file');
    
    // Use FormData for file uploads, otherwise use JSON
    if (hasFileFields) {
        const formData = new FormData(formElement);
        
        // Build answers object (excluding files)
        const answers = {};
        currentForm.fields.forEach(field => {
            if (field.type === 'file') {
                // Files are handled by FormData automatically - don't remove them
                return;
            } else if (field.type === 'checkbox') {
                const values = formData.getAll(field.name);
                if (values.length > 0) answers[field.name] = values;
            } else if (field.type === 'radio') {
                const value = formData.get(field.name);
                if (value) answers[field.name] = value;
            } else {
                const value = formData.get(field.name);
                if (value !== null && value !== '') {
                    answers[field.name] = value;
                }
            }
        });
        
        // Add formId and answers to FormData (files are already there from form element)
        formData.append('formId', currentForm._id);
        formData.append('answers', JSON.stringify(answers));
        
        try {
            const response = await fetch(`${API_URL}/submissions`, {
                method: 'POST',
                body: formData // Don't set Content-Type, browser will set it with boundary
            });
            
            await handleSubmissionResponse(response);
        } catch (error) {
            alert('Error submitting form: ' + error.message);
        }
    } else {
        // No files, use JSON
        const formData = new FormData(formElement);
        const answers = {};
        
        // Process form data
        currentForm.fields.forEach(field => {
            if (field.type === 'checkbox') {
                const values = formData.getAll(field.name);
                answers[field.name] = values;
            } else if (field.type === 'radio') {
                const value = formData.get(field.name);
                if (value) answers[field.name] = value;
            } else {
                const value = formData.get(field.name);
                if (value !== null && value !== '') {
                    answers[field.name] = value;
                }
            }
            
            // Handle conditional fields
            if (field.conditionalFields) {
                field.conditionalFields.forEach(conditional => {
                    conditional.fields.forEach(nestedField => {
                        if (nestedField.type === 'checkbox') {
                            const values = formData.getAll(nestedField.name);
                            if (values.length > 0) answers[nestedField.name] = values;
                        } else {
                            const value = formData.get(nestedField.name);
                            if (value !== null && value !== '') {
                                answers[nestedField.name] = value;
                            }
                        }
                    });
                });
            }
        });
        
        try {
            const response = await fetch(`${API_URL}/submissions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    formId: currentForm._id,
                    answers
                })
            });
            
            await handleSubmissionResponse(response);
        } catch (error) {
            alert('Error submitting form: ' + error.message);
        }
    }
}

async function handleSubmissionResponse(response) {
    const result = await response.json();
    
    if (!response.ok) {
        if (result.validationErrors) {
            Object.keys(result.validationErrors).forEach(fieldName => {
                const errorEl = document.getElementById(`error-${fieldName}`);
                if (errorEl) {
                    errorEl.textContent = result.validationErrors[fieldName].join(', ');
                }
            });
            // Scroll to first error
            const firstError = document.querySelector('.error-message:not(:empty)');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        } else {
            throw new Error(result.error || 'Failed to submit form');
        }
        return;
    }
    
    // Show success message
    document.getElementById('formContainer').style.display = 'none';
    document.getElementById('successMessage').style.display = 'block';
}

function backToList() {
    document.getElementById('formContainer').style.display = 'none';
    document.getElementById('successMessage').style.display = 'none';
    document.getElementById('formsList').style.display = 'block';
    currentForm = null;
    loadForms();
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('Loading forms from:', API_URL);
    loadForms();
});