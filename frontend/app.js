(() => {
    'use strict';

    const THEME_KEY = 'dashboard-theme';

    const themeToggle = document.getElementById('theme-toggle');
    const dropZone = document.getElementById('drop-zone');
    const browseBtn = document.getElementById('browse-btn');
    const fileInput = document.getElementById('file-input');
    const fileName = document.getElementById('file-name');
    const tablePlaceholder = document.getElementById('table-placeholder');
    const dataTable = document.getElementById('data-table');
    const dataTableHead = dataTable.querySelector('thead');
    const dataTableBody = dataTable.querySelector('tbody');
    const queryForm = document.getElementById('query-form');
    const queryInput = document.getElementById('query-input');
    const chatLog = document.getElementById('chat-log');
    const chatLoading = document.getElementById('chat-loading');
    const datasetIndicator = document.getElementById('dataset-indicator');
    const datasetLabel = datasetIndicator.querySelector('.dataset-label');
    const tableWrapper = document.querySelector('.table-wrapper');
    const pagination = document.getElementById('table-pagination');
    const paginationInfo = document.getElementById('table-pagination-info');
    const prevBtn = document.getElementById('table-prev');
    const nextBtn = document.getElementById('table-next');
    const offlineBanner = document.getElementById('offline-banner');
    const offlineRetryBtn = document.getElementById('offline-retry');
    const uploadError = document.getElementById('upload-error');
    const uploadErrorMessage = document.getElementById('upload-error-message');
    const uploadErrorDetail = document.getElementById('upload-error-detail');
    const uploadErrorDismiss = document.getElementById('upload-error-dismiss');

    const PAGE_SIZE = 50;

    // ----- Error helpers -----
    const isNetworkError = (err) =>
        err instanceof TypeError || err?.name === 'AbortError' || /NetworkError|Failed to fetch/i.test(err?.message || '');

    let lastNetworkAction = null;

    const showOfflineBanner = (retryFn) => {
        lastNetworkAction = retryFn || null;
        offlineRetryBtn.disabled = !lastNetworkAction;
        offlineBanner.hidden = false;
    };

    const hideOfflineBanner = () => {
        offlineBanner.hidden = true;
        lastNetworkAction = null;
    };

    offlineRetryBtn.addEventListener('click', () => {
        const action = lastNetworkAction;
        if (!action) {
            hideOfflineBanner();
            return;
        }
        hideOfflineBanner();
        action();
    });

    const showUploadError = (message, detail) => {
        uploadErrorMessage.textContent = message || 'Something went wrong.';
        if (detail) {
            uploadErrorDetail.textContent = detail;
            uploadErrorDetail.hidden = false;
        } else {
            uploadErrorDetail.hidden = true;
            uploadErrorDetail.textContent = '';
        }
        uploadError.hidden = false;
    };

    const hideUploadError = () => {
        uploadError.hidden = true;
        uploadErrorMessage.textContent = '';
        uploadErrorDetail.textContent = '';
        uploadErrorDetail.hidden = true;
    };

    uploadErrorDismiss.addEventListener('click', hideUploadError);

    const setDatasetIndicator = (name, rows) => {
        if (!name) {
            datasetIndicator.classList.remove('is-active');
            datasetLabel.textContent = 'No dataset loaded';
            datasetIndicator.title = 'No dataset loaded';
            return;
        }
        const rowText = typeof rows === 'number' ? ` · ${rows.toLocaleString()} rows` : '';
        const label = `${name}${rowText}`;
        datasetIndicator.classList.add('is-active');
        datasetLabel.textContent = label;
        datasetIndicator.title = label;
    };

    // ----- Toasts -----
    let toastContainer = null;

    const dismissToast = (toast) => {
        if (!toast || toast.dataset.leaving === 'true') return;
        toast.dataset.leaving = 'true';
        if (toast._timer) clearTimeout(toast._timer);
        toast.classList.add('is-leaving');
        toast.addEventListener('animationend', () => toast.remove(), { once: true });
    };

    const showToast = (message, type = 'success', duration = 2800) => {
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container';
            toastContainer.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastContainer);
        }
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

        const text = document.createElement('span');
        text.className = 'toast-text';
        text.textContent = message;
        toast.appendChild(text);

        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'toast-close';
        close.setAttribute('aria-label', 'Dismiss notification');
        close.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
        close.addEventListener('click', () => dismissToast(toast));
        toast.appendChild(close);

        toastContainer.appendChild(toast);
        toast._timer = setTimeout(() => dismissToast(toast), duration);
    };

    // Escape dismisses active toasts / ephemeral UI
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!toastContainer) return;
        const active = toastContainer.querySelectorAll('.toast:not(.is-leaving)');
        if (active.length === 0) return;
        e.preventDefault();
        active.forEach(dismissToast);
    });

    // ----- Data table -----
    let tableColumns = [];
    let tableRows = [];
    let currentPage = 1;

    const renderHead = (columns) => {
        dataTableHead.innerHTML = '';
        const headRow = document.createElement('tr');
        for (const col of columns) {
            const th = document.createElement('th');
            th.textContent = col;
            headRow.appendChild(th);
        }
        dataTableHead.appendChild(headRow);
    };

    const renderBody = (columns, rows) => {
        dataTableBody.innerHTML = '';
        const frag = document.createDocumentFragment();
        for (const row of rows) {
            const tr = document.createElement('tr');
            for (const col of columns) {
                const td = document.createElement('td');
                const value = row[col];
                td.textContent = value == null ? '' : String(value);
                tr.appendChild(td);
            }
            frag.appendChild(tr);
        }
        dataTableBody.appendChild(frag);
    };

    const updatePagination = () => {
        const total = tableRows.length;
        if (total <= PAGE_SIZE) {
            pagination.hidden = true;
            return;
        }
        const totalPages = Math.ceil(total / PAGE_SIZE);
        const start = (currentPage - 1) * PAGE_SIZE + 1;
        const end = Math.min(currentPage * PAGE_SIZE, total);
        paginationInfo.textContent = `Showing ${start.toLocaleString()}–${end.toLocaleString()} of ${total.toLocaleString()} rows · Page ${currentPage} of ${totalPages}`;
        prevBtn.disabled = currentPage <= 1;
        nextBtn.disabled = currentPage >= totalPages;
        pagination.hidden = false;
    };

    const renderPage = () => {
        const start = (currentPage - 1) * PAGE_SIZE;
        const slice = tableRows.slice(start, start + PAGE_SIZE);
        renderBody(tableColumns, slice);
        updatePagination();
        if (tableWrapper) tableWrapper.scrollTop = 0;
    };

    const renderTable = (columns, rows) => {
        tableColumns = columns || [];
        tableRows = rows || [];
        currentPage = 1;
        renderHead(tableColumns);
        renderPage();
        tablePlaceholder.hidden = true;
    };

    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage -= 1;
            renderPage();
        }
    });

    nextBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(tableRows.length / PAGE_SIZE);
        if (currentPage < totalPages) {
            currentPage += 1;
            renderPage();
        }
    });

    let currentTable = null;

    const fetchAndRenderTable = async (table) => {
        const url = table ? `/api/data?table=${encodeURIComponent(table)}` : '/api/data';
        const res = await fetch(url);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status === 'error') {
            throw new Error(data.error || `Failed to load data (${res.status})`);
        }
        currentTable = data.table || table || null;
        renderTable(data.columns, data.rows);
    };

    // ----- Theme toggle -----
    const applyTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(THEME_KEY, theme);
    };

    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    applyTheme(savedTheme);

    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // ----- File upload -----
    let uploading = false;

    const showSpinner = () => {
        let spinner = dropZone.querySelector('.upload-spinner');
        if (!spinner) {
            spinner = document.createElement('span');
            spinner.className = 'spinner spinner-lg upload-spinner';
            spinner.setAttribute('role', 'status');
            spinner.setAttribute('aria-label', 'Uploading');
            dropZone.appendChild(spinner);
        }
        dropZone.classList.add('is-uploading');
        fileName.textContent = 'Uploading…';
    };

    const hideSpinner = () => {
        const spinner = dropZone.querySelector('.upload-spinner');
        if (spinner) spinner.remove();
        dropZone.classList.remove('is-uploading');
    };

    const uploadFile = async (file) => {
        const body = new FormData();
        body.append('file', file);
        const res = await fetch('/api/upload', { method: 'POST', body });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status === 'error') {
            const err = new Error(data.error || `Upload failed (HTTP ${res.status})`);
            err.status = res.status;
            err.detail = data.detail || null;
            throw err;
        }
        return data;
    };

    const handleFile = async (file) => {
        if (!file || uploading) return;
        uploading = true;
        hideUploadError();
        showSpinner();
        try {
            const result = await uploadFile(file);
            hideOfflineBanner();
            fileName.textContent = `Uploaded "${file.name}" — ${result.rows} rows, ${result.columns.length} columns.`;
            setDatasetIndicator(file.name, result.rows);
            showToast(`Uploaded ${result.rows} rows into "${result.table}".`, 'success');
            try {
                await fetchAndRenderTable(result.table);
            } catch (err) {
                showToast(`Loaded but couldn't render: ${err.message}`, 'error');
            }
        } catch (err) {
            fileName.textContent = '';
            if (isNetworkError(err)) {
                showOfflineBanner(() => handleFile(file));
                showUploadError(
                    "Couldn't reach the server to upload your file.",
                    `File: ${file.name}`
                );
            } else {
                const status = err.status ? ` (HTTP ${err.status})` : '';
                showUploadError(err.message + status, err.detail || `File: ${file.name}`);
            }
            showToast(err.message, 'error');
        } finally {
            hideSpinner();
            uploading = false;
            fileInput.value = '';
        }
    };

    browseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!uploading) fileInput.click();
    });

    dropZone.addEventListener('click', () => {
        if (!uploading) fileInput.click();
    });

    dropZone.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
            e.preventDefault();
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    ['dragenter', 'dragover'].forEach((evt) => {
        dropZone.addEventListener(evt, (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!uploading) dropZone.classList.add('is-dragover');
        });
    });

    ['dragleave', 'drop'].forEach((evt) => {
        dropZone.addEventListener(evt, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('is-dragover');
        });
    });

    dropZone.addEventListener('drop', (e) => {
        if (uploading) return;
        const file = e.dataTransfer.files[0];
        handleFile(file);
    });

    // ----- Chat / query form -----
    const addMessage = (text, role) => {
        const emptyState = chatLog.querySelector('.chat-empty');
        if (emptyState) emptyState.remove();

        const msg = document.createElement('div');
        msg.className = `chat-message chat-message-${role}`;
        msg.textContent = text;
        chatLog.appendChild(msg);
        chatLog.scrollTop = chatLog.scrollHeight;
        return msg;
    };

    const addErrorMessage = (text, onRetry) => {
        const emptyState = chatLog.querySelector('.chat-empty');
        if (emptyState) emptyState.remove();

        const msg = document.createElement('div');
        msg.className = 'chat-message chat-message-error';

        const textEl = document.createElement('span');
        textEl.textContent = text;
        msg.appendChild(textEl);

        if (onRetry) {
            const retryBtn = document.createElement('button');
            retryBtn.type = 'button';
            retryBtn.className = 'chat-retry-btn';
            retryBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>Retry';
            retryBtn.addEventListener('click', () => {
                msg.remove();
                onRetry();
            });
            msg.appendChild(retryBtn);
        }

        chatLog.appendChild(msg);
        chatLog.scrollTop = chatLog.scrollHeight;
        return msg;
    };

    const setLoading = (isLoading) => {
        chatLoading.hidden = !isLoading;
        queryInput.disabled = isLoading;
    };

    let querying = false;

    const askData = async (question) => {
        const body = { question };
        if (currentTable) body.table_name = currentTable;
        const res = await fetch('/api/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = new Error(data.error || `Query failed (HTTP ${res.status})`);
            err.status = res.status;
            throw err;
        }
        return data.answer;
    };

    const runQuery = async (question, { echo = true } = {}) => {
        if (querying) return;
        if (echo) addMessage(question, 'user');

        querying = true;
        setLoading(true);
        try {
            const answer = await askData(question);
            hideOfflineBanner();
            addMessage(answer || '(empty response)', 'ai');
        } catch (err) {
            const retry = () => runQuery(question, { echo: false });
            if (isNetworkError(err)) {
                showOfflineBanner(retry);
                addErrorMessage("Couldn't reach the server. Check your connection.", retry);
            } else {
                addErrorMessage(`AI request failed: ${err.message}`, retry);
            }
        } finally {
            setLoading(false);
            querying = false;
            queryInput.focus();
        }
    };

    queryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (querying) return;
        const question = queryInput.value.trim();
        if (!question) return;
        queryInput.value = '';
        runQuery(question);
    });
})();
