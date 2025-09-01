let currentPage = 1;
let itemsPerPage = 5;
let currentFilter = 'all';
let currentDateFilter = 'all';
let currentSort = { column: 'id', direction: 'asc' };
let allReports = [];
let filteredReports = [];

document.addEventListener('DOMContentLoaded', function() {
    loadStats();
    setupEventListeners();
    loadAllReports();
});

function setupEventListeners() {
    document.addEventListener('click', function(e) {
        if (e.target.closest('.filter-dropdown')) {
            return;
        }
        
        if (!e.target.closest('.dropdown')) {
            closeAllDropdowns();
        }
        if (!e.target.closest('.action-menu')) {
            closeAllActionMenus();
        }
    });

    const newReportForm = document.getElementById('new-report-form');
    if (newReportForm) {
        newReportForm.addEventListener('submit', function(e) {
            e.preventDefault();
            submitNewReport();
        });
    }

    const editReportForm = document.getElementById('edit-report-form');
    if (editReportForm) {
        editReportForm.addEventListener('submit', function(e) {
            e.preventDefault();
            submitEditReport();
        });
    }

    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target.id);
        }
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const openModals = document.querySelectorAll('.modal.show');
            openModals.forEach(modal => closeModal(modal.id));
        }
    });
}

function loadAllReports() {
    console.log('Loading all reports...');
    fetch('/search')
        .then(response => response.json())
        .then(reports => {
            console.log('Loaded reports:', reports);
            allReports = reports;
            filteredReports = reports;
            updateTableWithPagination();
        })
        .catch(error => console.error('Error loading reports:', error));
}

function toggleDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    const allDropdowns = document.querySelectorAll('.dropdown-menu');
    
    allDropdowns.forEach(d => {
        if (d.id !== dropdownId) {
            d.classList.remove('show');
        }
    });
    
    dropdown.classList.toggle('show');
}

function toggleFilterDropdown(dropdownId, event) {
    event.stopPropagation();
    
    const dropdown = document.getElementById(dropdownId);
    const allDropdowns = document.querySelectorAll('.dropdown-menu');
    
    allDropdowns.forEach(d => {
        if (d.id !== dropdownId) {
            d.classList.remove('show');
        }
    });
    
    dropdown.classList.toggle('show');
}

function closeAllDropdowns() {
    const dropdowns = document.querySelectorAll('.dropdown-menu');
    dropdowns.forEach(dropdown => dropdown.classList.remove('show'));
}





function searchReports(query) {
    console.log('Searching reports:', query);
    currentPage = 1;
    
    const params = new URLSearchParams();
    if (query) {
        params.append('q', query);
    }
    if (currentFilter !== 'all') {
        params.append('status', currentFilter);
    }
    if (currentDateFilter !== 'all') {
        params.append('date', currentDateFilter);
    }
    
    const queryString = params.toString();
    const url = queryString ? `/search?${queryString}` : '/search';
    
    fetch(url)
        .then(response => response.json())
        .then(reports => {
            console.log('Search results:', reports);
            filteredReports = reports;
            updateTableWithPagination();
        })
        .catch(error => console.error('Error searching reports:', error));
}

function filterByStatus(status) {
    console.log('Filtering by status:', status);
    currentFilter = status;
    currentPage = 1;
    applyFilters();
    closeAllDropdowns();
    const statusDropdown = document.getElementById('status-dropdown');
    if (statusDropdown) {
        statusDropdown.classList.remove('show');
    }
}

function filterByDate(dateRange) {
    console.log('Filtering by date range:', dateRange);
    currentDateFilter = dateRange;
    currentPage = 1;
    applyFilters();
    closeAllDropdowns();
    const dateDropdown = document.getElementById('date-dropdown');
    if (dateDropdown) {
        dateDropdown.classList.remove('show');
    }
}

function applyFilters() {
    console.log('Applying filters - Status:', currentFilter, 'Date:', currentDateFilter);
    const params = new URLSearchParams();
    if (currentFilter !== 'all') {
        params.append('status', currentFilter);
    }
    if (currentDateFilter !== 'all') {
        params.append('date', currentDateFilter);
    }
    const queryString = params.toString();
    const url = queryString ? `/search?${queryString}` : '/search';
    console.log('Fetching from URL:', url);
    fetch(url)
        .then(response => response.json())
        .then(reports => {
            console.log('Filter results:', reports);
            filteredReports = reports;
            updateTableWithPagination();
        })
        .catch(error => console.error('Error applying filters:', error));
}

function sortTable(column) {
    console.log('Sorting by column:', column);
    
    if (currentSort.column === column) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.column = column;
        currentSort.direction = 'asc';
    }
    
    const columnIndex = getColumnIndex(column);
    if (columnIndex === -1) return;
    
    filteredReports.sort((a, b) => {
        let aValue = a[column];
        let bValue = b[column];
        
        if (column === 'submission_date') {
            aValue = new Date(aValue);
            bValue = new Date(bValue);
        } else {
            aValue = String(aValue).toLowerCase();
            bValue = String(bValue).toLowerCase();
        }
        
        if (aValue < bValue) return currentSort.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return currentSort.direction === 'asc' ? 1 : -1;
        return 0;
    });
    
    updateSortIndicators(column);
    updateTableWithPagination();
}

function getColumnIndex(column) {
    const columns = ['id', 'title', 'submission_date', 'category', 'status'];
    return columns.indexOf(column);
}

function updateSortIndicators(activeColumn) {
    const headers = document.querySelectorAll('.reports-table th');
    headers.forEach((header, index) => {
        const sortIcon = header.querySelector('i');
        if (sortIcon) {
            sortIcon.className = 'fas fa-sort';
        }
    });
    
    const activeHeader = document.querySelector(`th[onclick*="${activeColumn}"]`);
    if (activeHeader) {
        const sortIcon = activeHeader.querySelector('i');
        if (sortIcon) {
            sortIcon.className = currentSort.direction === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
        }
    }
}

function toggleActionMenu(reportId) {
    console.log('Toggling action menu for report:', reportId);
    
    if (!reportId) {
        console.error('No report ID provided for action menu');
        return;
    }
    
    const actionDropdown = document.getElementById(`action-${reportId}`);
    if (!actionDropdown) {
        console.error(`Action dropdown not found for report ${reportId}`);
        return;
    }
    
    const allActionDropdowns = document.querySelectorAll('.action-dropdown');
    
    allActionDropdowns.forEach(dropdown => {
        if (dropdown.id !== `action-${reportId}`) {
            dropdown.classList.remove('show');
        }
    });
    
    actionDropdown.classList.toggle('show');
    console.log(`Action menu ${actionDropdown.classList.contains('show') ? 'opened' : 'closed'} for report ${reportId}`);
    
    if (actionDropdown.classList.contains('show')) {
        positionActionDropdown(actionDropdown);
    }
}

function positionActionDropdown(dropdown) {
    const rect = dropdown.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const dropdownHeight = dropdown.offsetHeight;
    
    if (rect.bottom + dropdownHeight > viewportHeight) {
        dropdown.style.top = 'auto';
        dropdown.style.bottom = '100%';
        dropdown.style.marginBottom = '5px';
    } else {
        dropdown.style.top = '100%';
        dropdown.style.bottom = 'auto';
        dropdown.style.marginBottom = '0';
    }
}

function closeAllActionMenus() {
    const actionDropdowns = document.querySelectorAll('.action-dropdown');
    actionDropdowns.forEach(dropdown => dropdown.classList.remove('show'));
}

function viewReport(reportId) {
    console.log('Viewing report:', reportId);
    if (!reportId) {
        console.error('No report ID provided for view');
        alert('Error: No report ID provided');
        return;
    }
    
    fetch(`/report/${reportId}`)
        .then(response => {
            console.log('View response status:', response.status);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(report => {
            console.log('Report data for view:', report);
            document.getElementById('view-report-title').textContent = report.title;
            document.getElementById('view-report-content').innerHTML = `
                <div class="report-details">
                    <div class="detail-row">
                        <strong>Report ID:</strong> ${report.id}
                    </div>
                    <div class="detail-row">
                        <strong>Title:</strong> ${report.title}
                    </div>
                    <div class="detail-row">
                        <strong>Submission Date:</strong> ${report.submission_date}
                    </div>
                    <div class="detail-row">
                        <strong>Category:</strong> ${report.category}
                    </div>
                    <div class="detail-row">
                        <strong>Status:</strong> <span class="status ${report.status}">• ${report.status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                    </div>
                </div>
            `;
            openModal('view-report-modal');
        })
        .catch(error => {
            console.error('Error loading report for view:', error);
            alert('Error loading report: ' + error.message);
        });
    
    closeAllActionMenus();
}

function editReport(reportId) {
    console.log('Editing report:', reportId);
    if (!reportId) {
        console.error('No report ID provided for edit');
        alert('Error: No report ID provided');
        return;
    }
    
    fetch(`/report/${reportId}`)
        .then(response => {
            console.log('Edit response status:', response.status);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(report => {
            console.log('Report data for edit:', report);
            
            document.getElementById('edit-report-id').value = report.id;
            document.getElementById('edit-report-title').value = report.title;
            document.getElementById('edit-report-category').value = report.category;
            document.getElementById('edit-report-status').value = report.status;
            document.getElementById('edit-report-description').value = report.description || '';
            
            openModal('edit-report-modal');
        })
        .catch(error => {
            console.error('Error loading report for edit:', error);
            alert('Error loading report for edit: ' + error.message);
        });
    
    closeAllActionMenus();
}

function submitEditReport() {
    console.log('Submitting edit report...');
    const form = document.getElementById('edit-report-form');
    if (!form) {
        console.error('Edit form not found');
        alert('Error: Edit form not found');
        return;
    }
    
    const formData = new FormData(form);
    
    const reportData = {
        id: formData.get('id'),
        title: formData.get('title'),
        category: formData.get('category'),
        status: formData.get('status'),
        description: formData.get('description')
    };
    
    console.log('Edit report data:', reportData);
    
    fetch('/edit-report', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData)
    })
    .then(response => {
        console.log('Edit response status:', response.status);
        return response.json();
    })
    .then(data => {
        console.log('Edit response data:', data);
        if (data.success) {
            closeModal('edit-report-modal');
            loadAllReports();
            alert('Report updated successfully!');
        } else {
            console.error('Error updating report:', data.error);
            alert('Error updating report: ' + (data.error || 'Unknown error'));
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Error updating report: ' + error.message);
    });
}

function downloadReport(reportId) {
    console.log('Downloading report:', reportId);
    if (!reportId) {
        console.error('No report ID provided');
        alert('Error: No report ID provided');
        return;
    }
    
    try {
        window.location.href = `/report/${reportId}/download`;
        closeAllActionMenus();
    } catch (error) {
        console.error('Error downloading report:', error);
        alert('Error downloading report: ' + error.message);
    }
}

function downloadSubmittedReport(reportId) {
    console.log('Downloading submitted report:', reportId);
    if (!reportId) {
        console.error('No report ID provided for submitted report');
        alert('Error: No report ID provided');
        return;
    }
    
    try {
        window.location.href = `/report/${reportId}/download`;
    } catch (error) {
        console.error('Error downloading submitted report:', error);
        alert('Error downloading report: ' + error.message);
    }
}

function deleteReport(reportId) {
    console.log('Deleting report:', reportId);
    if (!reportId) {
        console.error('No report ID provided for delete');
        alert('Error: No report ID provided');
        return;
    }
    
    if (confirm('Are you sure you want to delete this report?')) {
        try {
            window.location.href = `/report/${reportId}/delete`;
        } catch (error) {
            console.error('Error navigating to delete page:', error);
            alert('Error navigating to delete page: ' + error.message);
        }
    }
    closeAllActionMenus();
}

function openNewReport() {
    openModal('new-report-modal');
}

function submitNewReport() {
    console.log('Submitting new report...');
    const form = document.getElementById('new-report-form');
    if (!form) {
        console.error('Form not found');
        alert('Error: Form not found');
        return;
    }
    
    const formData = new FormData(form);
    
    const reportData = {
        title: formData.get('title'),
        category: formData.get('category'),
        description: formData.get('description')
    };
    
    console.log('Report data:', reportData);
    
    fetch('/new-report', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData)
    })
    .then(response => {
        console.log('Response status:', response.status);
        return response.json();
    })
    .then(data => {
        console.log('Response data:', data);
        if (data.success) {
            closeModal('new-report-modal');
            console.log('Redirecting to submitted page...');
            window.location.href = '/report-submitted';
        } else {
            console.error('Error creating report:', data.error);
            alert('Error creating report: ' + (data.error || 'Unknown error'));
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Error creating report: ' + error.message);
    });
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('show');
    document.body.style.overflow = 'auto';
}

function changePage(page) {
    console.log('Changing page to:', page);
    const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
    console.log('Total pages:', totalPages, 'Current page:', currentPage);
    
    if (page === 'prev' && currentPage > 1) {
        currentPage--;
        console.log('Going to previous page:', currentPage);
    } else if (page === 'next' && currentPage < totalPages) {
        currentPage++;
        console.log('Going to next page:', currentPage);
    } else if (typeof page === 'number' && page >= 1 && page <= totalPages) {
        currentPage = page;
        console.log('Going to specific page:', currentPage);
    }
    
    updateTableWithPagination();
}

function updateTableWithPagination() {
    console.log('Updating table with pagination');
    console.log('Filtered reports:', filteredReports.length);
    console.log('Current page:', currentPage);
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageReports = filteredReports.slice(startIndex, endIndex);
    
    console.log('Page reports:', pageReports.length, 'from', startIndex, 'to', endIndex);
    
    updateTable(pageReports);
    updatePaginationButtons();
    updatePagination(filteredReports.length);
}

function updatePaginationButtons() {
    const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
    console.log('Updating pagination buttons. Total pages:', totalPages);
    
    const buttons = document.querySelectorAll('.pagination-btn');
    buttons.forEach(button => {
        button.classList.remove('active');
        if (button.dataset.page == currentPage) {
            button.classList.add('active');
        }
    });
    
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    
    if (prevBtn) {
        prevBtn.disabled = currentPage === 1;
    }
    if (nextBtn) {
        nextBtn.disabled = currentPage === totalPages;
    }
    
    updatePageNumberButtons(totalPages);
}

function updatePageNumberButtons(totalPages) {
    const paginationControls = document.querySelector('.pagination-controls');
    const existingButtons = paginationControls.querySelectorAll('.pagination-btn[data-page]');
    
    existingButtons.forEach(button => {
        if (button.dataset.page && !['prev', 'next'].includes(button.dataset.page)) {
            button.remove();
        }
    });
    
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            const button = document.createElement('button');
            button.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
            button.textContent = i;
            button.dataset.page = i;
            button.onclick = () => changePage(i);
            
            if (i === 1) {
                prevBtn.parentNode.insertBefore(button, prevBtn.nextSibling);
            } else {
                nextBtn.parentNode.insertBefore(button, nextBtn);
            }
        }
    }
}

function updatePagination(totalItems) {
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(currentPage * itemsPerPage, totalItems);
    
    document.getElementById('start-index').textContent = startIndex;
    document.getElementById('end-index').textContent = endIndex;
    document.getElementById('total-count').textContent = totalItems;
}

function updateTable(reports) {
    const tbody = document.getElementById('reports-table-body');
    if (!tbody) return;
    
    if (reports.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 2rem; color: #64748b;">
                    No reports found
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = reports.map(report => `
        <tr data-report-id="${report.id}">
            <td>${report.id}</td>
            <td>${report.title}</td>
            <td>${report.submission_date}</td>
            <td>${report.category}</td>
            <td><span class="status ${report.status}">• ${report.status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span></td>
            <td>
                <div class="action-menu" onclick="toggleActionMenu('${report.id}')">
                    <i class="fas fa-ellipsis-h"></i>
                    <div class="action-dropdown" id="action-${report.id}">
                        <a href="#" class="action-item" onclick="viewReport('${report.id}')">
                            <i class="fas fa-eye"></i> View
                        </a>
                        <a href="#" class="action-item" onclick="editReport('${report.id}')">
                            <i class="fas fa-edit"></i> Edit
                        </a>
                        <a href="#" class="action-item" onclick="downloadReport('${report.id}')">
                            <i class="fas fa-download"></i> Download
                        </a>
                        <a href="#" class="action-item delete" onclick="deleteReport('${report.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </a>
                    </div>
                </div>
            </td>
        </tr>
    `).join('');
}

function loadStats() {
    fetch('/api/stats')
        .then(response => response.json())
        .then(stats => {
            document.getElementById('total-reports').textContent = stats.total;
            document.getElementById('approved-reports').textContent = stats.approved;
            document.getElementById('pending-reports').textContent = stats.pending;
            document.getElementById('in-progress-reports').textContent = stats.in_progress;
        })
        .catch(error => console.error('Error loading stats:', error));
} 