// ESP Website JavaScript
let espData = null;
let currentPlaceholderIndex = 0;

// Sample problems for placeholder rotation
const sampleProblems = [
    "low flow rate",
    "high discharge pressure", 
    "erratic current",
    "low wellhead pressure",
    "high temperature",
    "unit will not start"
];

// Load ESP data from JSON file
async function loadESPData() {
    try {
        const response = await fetch('/static/complete_esp_decision_tree.json');
        espData = await response.json();
        console.log('ESP data loaded successfully:', espData);
    } catch (error) {
        console.error('Error loading ESP data:', error);
        espData = {};
    }
}

// Parse search query to extract main category and subcategory
function parseSearchQuery(query) {
    const searchMappings = {
        'unit will not start': { category: 'Unit (VSD-Switchboard) Condition', subcategory: 'Unit will not start' },
        'unit is shutting down': { category: 'Unit (VSD-Switchboard) Condition', subcategory: 'UNIT_IS_SHUTTING_DOWN' },
        'unit is running': { category: 'Unit (VSD-Switchboard) Condition', subcategory: 'UNIT_IS_RUNNING' },
        
        'low flow rate': { category: 'FLOW RATE', subcategory: 'LOW' },
        'no flow rate': { category: 'FLOW RATE', subcategory: 'No Flow Rate' },
        'normal flow rate': { category: 'FLOW RATE', subcategory: 'NORMAL' },
        'high flow rate': { category: 'FLOW RATE', subcategory: 'HIGH' },
        
        'low wellhead pressure': { category: 'WELLHEAD PRESSURE', subcategory: 'LOW' },
        'no wellhead pressure': { category: 'WELLHEAD PRESSURE', subcategory: 'No Flow Rate' },
        'normal wellhead pressure': { category: 'WELLHEAD PRESSURE', subcategory: 'NORMAL' },
        'high wellhead pressure': { category: 'WELLHEAD PRESSURE', subcategory: 'HIGH' },
        
        'low pressure': { category: 'WELLHEAD PRESSURE', subcategory: 'LOW' }, // Default to wellhead
        'high pressure': { category: 'WELLHEAD PRESSURE', subcategory: 'HIGH' }, // Default to wellhead
        
        'low current': { category: 'OPERATING CURRENT', subcategory: 'LOW' },
        'no current': { category: 'OPERATING CURRENT', subcategory: 'No output current' },
        'normal current': { category: 'OPERATING CURRENT', subcategory: 'NORMAL' },
        'high current': { category: 'OPERATING CURRENT', subcategory: 'HIGH' },
        'erratic current': { category: 'OPERATING CURRENT', subcategory: '4_ERRATIC_CURRENT' },
        'steady current': { category: 'OPERATING CURRENT', subcategory: 'NORMAL' },
        
        'low discharge pressure': { category: 'PUMP DISCHARGE PRESSURE', subcategory: 'LOW' },
        'no discharge pressure': { category: 'PUMP DISCHARGE PRESSURE', subcategory: 'No Pressure' },
        'normal discharge pressure': { category: 'PUMP DISCHARGE PRESSURE', subcategory: 'NORMAL' },
        'high discharge pressure': { category: 'PUMP DISCHARGE PRESSURE', subcategory: 'HIGH' },
        
        'low intake pressure': { category: 'PUMP INTAKE PRESSURE', subcategory: 'LOW' },
        'no intake pressure': { category: 'PUMP INTAKE PRESSURE', subcategory: 'No Flow Rate' },
        'normal intake pressure': { category: 'PUMP INTAKE PRESSURE', subcategory: 'NORMAL' },
        'high intake pressure': { category: 'PUMP INTAKE PRESSURE', subcategory: 'HIGH' },
        
        'low temperature': { category: 'MOTOR TEMPERATURE', subcategory: 'LOW' },
        'normal temperature': { category: 'MOTOR TEMPERATURE', subcategory: 'NORMAL' },
        'high temperature': { category: 'MOTOR TEMPERATURE', subcategory: 'HIGH' }
    };

    const mapping = searchMappings[query];
    
    if (mapping) {
        return {
            mainCategory: mapping.category,
            subCategory: mapping.subcategory
        };
    }

    return { mainCategory: '', subCategory: '' };
}

// Search ESP diagnostics based on main category and subcategory
function searchESPDiagnostics(mainCategory, subCategory) {
    const searchMain = mainCategory.trim().toUpperCase();
    const searchSub = subCategory.trim().toUpperCase();
    
    let foundMainKey = null;
    for (const key of Object.keys(espData)) {
        if (key.trim().toUpperCase() === searchMain) {
            foundMainKey = key;
            break;
        }
    }
    
    if (!foundMainKey) {
        console.log(`❌ HATA: '${mainCategory}' Ana Başlığı bulunamadı.`);
        return [];
    }
    
    const subCategories = espData[foundMainKey];
    
    let foundSubKey = null;
    for (const key of Object.keys(subCategories)) {
        if (key.trim().toUpperCase() === searchSub) {
            foundSubKey = key;
            break;
        }
    }
    
    if (!foundSubKey) {
        console.log(`❌ HATA: '${foundMainKey}' altında '${subCategory}' Alt Başlığı bulunamadı.`);
        console.log(`Mevcut Alt Başlıklar: ${Object.keys(subCategories).join(', ')}`);
        return [];
    }
    
    const results = subCategories[foundSubKey];
    console.log(`Found ${results.length} results for ${foundMainKey} -> ${foundSubKey}`);
    
    return results.map(scenario => ({
        category: foundMainKey,
        subcategory: foundSubKey,
        possibleCause: scenario['POSSIBLE CAUSE'] || '',
        correctiveAction: scenario['CORRECTIVE ACTION'] || ''
    }));
}

// Search problems function
function searchProblems(query) {
    if (!espData || Object.keys(espData).length === 0) {
        console.log('ESP data not loaded yet');
        return [];
    }

    console.log('Searching for:', query);
    
    if (query.trim() === "") {
        console.log('Empty query');
        return [];
    }

    const parsedQuery = parseSearchQuery(query.toLowerCase().trim());
    console.log('Parsed query:', parsedQuery);

    if (!parsedQuery.mainCategory || !parsedQuery.subCategory) {
        console.log('Could not parse query properly');
        return [];
    }

    return searchESPDiagnostics(parsedQuery.mainCategory, parsedQuery.subCategory);
}

// Display search results
function displayResults(results, searchedCategories = []) {
    console.log('🎯 displayResults called with:', results);
    console.log('🎯 Searched categories:', searchedCategories);
    
    const resultsContainer = document.getElementById('results');
    const resultsTable = document.getElementById('results-table');
    const resultsTbody = document.getElementById('results-tbody');
    const searchedCategoriesDiv = document.getElementById('searched-categories');
    const categoriesListDiv = document.getElementById('categories-list');
    
    if (!results || results.length === 0) {
        console.log('❌ No results to display');
        resultsContainer.style.display = 'none';
        return;
    }
    
    console.log('✅ Displaying results:', results.length);
    resultsContainer.style.display = 'block';
    resultsTbody.innerHTML = '';
    
    // Display searched categories if provided
    if (searchedCategories && searchedCategories.length > 0) {
        searchedCategoriesDiv.style.display = 'block';
        categoriesListDiv.innerHTML = '';
        
        searchedCategories.forEach(category => {
            const badge = document.createElement('div');
            badge.className = 'category-badge';
            badge.textContent = category;
            categoriesListDiv.appendChild(badge);
        });
    } else {
        searchedCategoriesDiv.style.display = 'none';
    }
    
    // Get unique categories and subcategories from results
    const uniqueCategories = [];
    const seen = new Set();
    
    results.forEach(result => {
        const key = `${result.category}|${result.subcategory}`;
        if (!seen.has(key)) {
            seen.add(key);
            uniqueCategories.push({
                category: result.category,
                subcategory: result.subcategory
            });
        }
    });
    
    console.log('All results:', results);
    console.log('Unique categories:', uniqueCategories);
    
    // Create dynamic table header
    const thead = resultsTable.querySelector('thead tr');
    thead.innerHTML = '';
    
    // Add category/subcategory columns for each unique combination
    uniqueCategories.forEach(item => {
        thead.innerHTML += `
            <th>Category</th>
            <th>Subcategory</th>
        `;
    });
    
    // Add final columns
    thead.innerHTML += `
        <th>Possible Cause</th>
        <th>Corrective Action</th>
    `;
    
    // Display results
    results.forEach((result, index) => {
        const tableRow = document.createElement('tr');
        
        let rowHTML = '';
        
        // Add category/subcategory cells for each unique combination
        uniqueCategories.forEach(item => {
            if (item.category === result.category && item.subcategory === result.subcategory) {
                rowHTML += `
                    <td><strong>${result.category}</strong></td>
                    <td><em>${result.subcategory}</em></td>
                `;
            } else {
                rowHTML += `
                    <td><strong>${item.category}</strong></td>
                    <td><em>${item.subcategory}</em></td>
                `;
            }
        });
        
        // Add final columns
        rowHTML += `
            <td>${result.possibleCause}</td>
            <td>${result.correctiveAction}</td>
        `;
        
        tableRow.innerHTML = rowHTML;
        resultsTbody.appendChild(tableRow);
    });
}

// Handle manual search
async function handleManualSearch() {
    console.log('Manual search button clicked!');
    
    // Get selected values
    const selectedConditions = [];
    
    // Check each category for selected values
    const categories = [
        { name: 'flow_rate', display: 'flow rate' },
        { name: 'wellhead_pressure', display: 'wellhead pressure' },
        { name: 'operating_current', display: 'operating current' },
        { name: 'pump_discharge_pressure', display: 'pump discharge pressure' },
        { name: 'pump_intake_pressure', display: 'pump intake pressure' },
        { name: 'motor_temperature', display: 'motor temperature' }
    ];
    
    categories.forEach(category => {
        const selected = document.querySelector(`input[name="${category.name}"]:checked`);
        if (selected) {
            const value = selected.value;
            let condition = '';
            
            // Convert to search-friendly format
            if (value === 'No Flow Rate') {
                condition = 'no flow rate';
            } else if (value === 'No output current') {
                condition = 'no current';
            } else if (value === 'No Pressure') {
                condition = 'no pressure';
            } else if (value === '4_ERRATIC_CURRENT') {
                condition = 'erratic current';
            } else if (value === '5_UNDERLOAD') {
                condition = 'underload';
            } else if (value === '6_OVERLOAD') {
                condition = 'overload';
            } else {
                condition = `${value.toLowerCase()} ${category.display}`;
            }
            
            selectedConditions.push(condition);
        }
    });
    
    if (selectedConditions.length === 0) {
        alert('Please select at least one condition');
        return;
    }
    
    console.log('Selected conditions:', selectedConditions);
    
    // Create search query
    const query = selectedConditions.join(' and ');
    console.log('Generated query:', query);
    
    // Show loading state
    const manualSearchBtn = document.getElementById('manual-search-btn');
    const originalText = manualSearchBtn.innerHTML;
    manualSearchBtn.innerHTML = '<span>Searching...</span>';
    manualSearchBtn.disabled = true;
    
    try {
        console.log('Sending manual search request to backend...');
        
        // Test connection first
        const isConnected = await testAPIConnection();
        if (!isConnected) {
            alert('Backend connection failed. Please make sure the server is running.');
            return;
        }
        
        // Use backend API
        const response = await fetch('/api/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: query })
        });
        
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            console.log('✅ Search successful!');
            console.log('Results count:', data.total_results);
            console.log('Results:', data.results);
            
            // Convert backend results to frontend format
            const results = data.results.map(result => ({
                category: result.category,
                subcategory: result.subcategory,
                possibleCause: result.possible_cause,
                correctiveAction: result.corrective_action
            }));
            
            console.log('Converted results:', results);
            
            // Get searched categories from backend response
            const searchedCategories = data.searched_categories || [];
            console.log('Searched categories:', searchedCategories);
            
            displayResults(results, searchedCategories);
            
            // Scroll to results
            document.getElementById('results').scrollIntoView({ 
                behavior: 'smooth' 
            });
        } else {
            console.error('❌ Manual search failed:', data.message);
            alert('Manual search failed: ' + data.message);
        }
    } catch (error) {
        console.error('Error during manual search:', error);
        // Better error message for mobile
        if (window.innerWidth <= 768) {
            alert('Mobil arama hatası. Lütfen tekrar deneyin.');
        } else {
            alert('Error during manual search. Please try again.');
        }
    } finally {
        // Restore button state
        manualSearchBtn.innerHTML = originalText;
        manualSearchBtn.disabled = false;
    }
}

// Handle clear selections
function clearSelections() {
    console.log('Clear selections clicked!');
    
    // Clear all radio buttons
    const radioButtons = document.querySelectorAll('input[type="radio"]');
    radioButtons.forEach(radio => {
        radio.checked = false;
    });
    
    console.log('All selections cleared');
}

// Handle search form submission
async function handleSearch(event) {
    event.preventDefault();
    
    console.log('Search button clicked!');
    
    const searchInput = document.getElementById('search-input');
    const query = searchInput.value.trim();
    
    console.log('Query:', query);
    
    if (query === '') {
        alert('Please enter a search term');
        return;
    }
    
    // Show loading state
    const searchBtn = document.getElementById('search-btn');
    const originalText = searchBtn.innerHTML;
    searchBtn.innerHTML = '<span>Searching...</span>';
    searchBtn.disabled = true;
    
    try {
        console.log('Sending request to backend...');
        
        // Test connection first
        const isConnected = await testAPIConnection();
        if (!isConnected) {
            alert('Backend connection failed. Please make sure the server is running.');
            return;
        }
        
        // Use backend API for both single and multiple searches
        console.log('Fetching from: /api/search');
        const response = await fetch('/api/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: query })
        });
        
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            console.log('✅ Search successful!');
            console.log('Results count:', data.total_results);
            console.log('Results:', data.results);
            
            // Convert backend results to frontend format
            const results = data.results.map(result => ({
                category: result.category,
                subcategory: result.subcategory,
                possibleCause: result.possible_cause,
                correctiveAction: result.corrective_action
            }));
            
            console.log('Converted results:', results);
            
            // Get searched categories from backend response
            const searchedCategories = data.searched_categories || [];
            console.log('Searched categories:', searchedCategories);
            
            displayResults(results, searchedCategories);
            
            // Scroll to results
            document.getElementById('results').scrollIntoView({ 
                behavior: 'smooth' 
            });
        } else {
            console.error('❌ Search failed:', data.message);
            alert('Search failed: ' + data.message);
        }
    } catch (error) {
        console.error('Error during search:', error);
        // Better error message for mobile
        if (window.innerWidth <= 768) {
            alert('Mobil arama hatası. Lütfen tekrar deneyin.');
        } else {
            alert('Error during search. Please try again.');
        }
    } finally {
        // Restore button state
        searchBtn.innerHTML = originalText;
        searchBtn.disabled = false;
    }
}

// Handle sample problem clicks
async function handleSampleProblemClick(event) {
    const searchInput = document.getElementById('search-input');
    const problemText = event.currentTarget.getAttribute('data-search');
    
    searchInput.value = problemText;
    
    // Trigger search using the same async function
    await handleSearch(event);
}

// Handle Search Manually button click
function handleSearchManuallyClick(event) {
    event.preventDefault();
    // Scroll to additional section
    const additionalSection = document.querySelector('.additional-section');
    if (additionalSection) {
        additionalSection.scrollIntoView({ behavior: 'smooth' });
    }
}

// Rotate placeholder text
function rotatePlaceholder() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.placeholder = `Try: ${sampleProblems[currentPlaceholderIndex]}`;
        currentPlaceholderIndex = (currentPlaceholderIndex + 1) % sampleProblems.length;
    }
}



// Test API connection
async function testAPIConnection() {
    try {
        console.log('Testing API connection...');
        const response = await fetch('/api/test');
        const data = await response.json();
        console.log('API connection successful:', data);
        return true;
    } catch (error) {
        console.error('API connection failed:', error);
        return false;
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Test API connection first
    testAPIConnection();
    
    // Load ESP data
    loadESPData();
    
    // Set up event listeners
    const searchForm = document.getElementById('search-form');
    if (searchForm) {
        searchForm.addEventListener('submit', handleSearch);
    }
    
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', handleSearch);
        // Add touch events for mobile - without preventDefault
        searchBtn.addEventListener('touchstart', function(e) {
            this.style.transform = 'scale(0.95)';
        });
        searchBtn.addEventListener('touchend', function(e) {
            this.style.transform = 'scale(1)';
            // Don't call handleSearch here to avoid double execution
        });
    }
    
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(event) {
            if (event.key === 'Enter') {
                handleSearch(event);
            }
        });
        // Prevent zoom on iOS when focusing input
        searchInput.addEventListener('focus', function() {
            if (window.innerWidth <= 768) {
                this.style.fontSize = '16px';
            }
        });
    }
    
    
    // Set up sample problem clicks
    const sampleProblems = document.querySelectorAll('.sample-problem');
    sampleProblems.forEach(problem => {
        problem.addEventListener('click', handleSampleProblemClick);
    });
    
    // Set up Search Manually button
    const searchManuallyBtn = document.querySelector('.search-manually-btn');
    if (searchManuallyBtn) {
        searchManuallyBtn.addEventListener('click', handleSearchManuallyClick);
    }
    
    // Add manual search event listeners
    const manualSearchBtn = document.getElementById('manual-search-btn');
    if (manualSearchBtn) {
        manualSearchBtn.addEventListener('click', handleManualSearch);
        // Add touch events for mobile - without preventDefault
        manualSearchBtn.addEventListener('touchstart', function(e) {
            this.style.transform = 'scale(0.95)';
        });
        manualSearchBtn.addEventListener('touchend', function(e) {
            this.style.transform = 'scale(1)';
            // Don't call handleManualSearch here to avoid double execution
        });
    }
    
    const clearSelectionsBtn = document.getElementById('clear-selections-btn');
    if (clearSelectionsBtn) {
        clearSelectionsBtn.addEventListener('click', clearSelections);
        // Add touch events for mobile - without preventDefault
        clearSelectionsBtn.addEventListener('touchstart', function(e) {
            this.style.transform = 'scale(0.95)';
        });
        clearSelectionsBtn.addEventListener('touchend', function(e) {
            this.style.transform = 'scale(1)';
            // Don't call clearSelections here to avoid double execution
        });
    }
    
    // Start placeholder rotation
    rotatePlaceholder();
    setInterval(rotatePlaceholder, 3000);
    
    console.log('ESP Website initialized successfully');
    
    // Mobile optimization
    setTimeout(() => {
        // Fix manual search actions for mobile
        const actionsDiv = document.querySelector('.manual-search-actions');
        if (actionsDiv) {
            // Check if mobile
            const isMobile = window.innerWidth <= 768;
            
            if (isMobile) {
                actionsDiv.style.display = 'flex';
                actionsDiv.style.flexDirection = 'column';
                actionsDiv.style.gap = '1rem';
                actionsDiv.style.width = '100%';
                
                const buttons = actionsDiv.querySelectorAll('button');
                buttons.forEach(button => {
                    button.style.width = '100%';
                    button.style.minHeight = '44px';
                    button.style.fontSize = '1rem';
                });
            } else {
                actionsDiv.style.display = 'flex';
                actionsDiv.style.flexDirection = 'row';
                actionsDiv.style.justifyContent = 'center';
                actionsDiv.style.gap = '1.5rem';
                actionsDiv.style.alignItems = 'center';
                actionsDiv.style.width = '100%';
                
                const buttons = actionsDiv.querySelectorAll('button');
                buttons.forEach(button => {
                    button.style.display = 'inline-block';
                    button.style.flex = '0 0 auto';
                    button.style.whiteSpace = 'nowrap';
                    button.style.minWidth = '120px';
                    button.style.maxWidth = '200px';
                });
            }
            
            console.log('Mobile optimization applied!');
        }
        
        // Fix manual search grid for mobile
        const gridDiv = document.querySelector('.manual-search-grid');
        if (gridDiv && window.innerWidth <= 768) {
            gridDiv.style.display = 'grid';
            gridDiv.style.gridTemplateColumns = '1fr';
            gridDiv.style.gap = '1rem';
            gridDiv.style.margin = '0 1rem';
        }
    }, 1000);
    
    // Handle window resize for responsive behavior
    window.addEventListener('resize', () => {
        const actionsDiv = document.querySelector('.manual-search-actions');
        const gridDiv = document.querySelector('.manual-search-grid');
        const isMobile = window.innerWidth <= 768;
        
        if (actionsDiv) {
            if (isMobile) {
                actionsDiv.style.flexDirection = 'column';
                actionsDiv.style.gap = '1rem';
                const buttons = actionsDiv.querySelectorAll('button');
                buttons.forEach(button => {
                    button.style.width = '100%';
                });
            } else {
                actionsDiv.style.flexDirection = 'row';
                actionsDiv.style.gap = '1.5rem';
                const buttons = actionsDiv.querySelectorAll('button');
                buttons.forEach(button => {
                    button.style.width = 'auto';
                });
            }
        }
        
        if (gridDiv) {
            if (isMobile) {
                gridDiv.style.display = 'grid';
                gridDiv.style.gridTemplateColumns = '1fr';
                gridDiv.style.gap = '1rem';
                gridDiv.style.margin = '0 1rem';
            } else {
                gridDiv.style.display = 'flex';
                gridDiv.style.flexWrap = 'nowrap';
                gridDiv.style.gap = '0.3rem';
                gridDiv.style.margin = '0';
            }
        }
    });
});


