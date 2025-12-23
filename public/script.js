document.addEventListener('DOMContentLoaded', () => {
    const alumniList = document.getElementById('alumniList');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const scrapeBtn = document.getElementById('scrapeBtn');
    const yearSelect = document.getElementById('yearSelect');
    const loading = document.getElementById('loading');

    let alumniData = [];

    // Populate year dropdown (from 1983 to 2029)
    function populateYearDropdown() {
        const startYear = 1983;
        const endYear = 2029;
        for (let year = startYear; year <= endYear; year++) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            yearSelect.appendChild(option);
        }
    }

    // Function to display alumni cards
    function displayAlumni(data) {
        alumniList.innerHTML = '';
        if (data.length === 0) {
            alumniList.innerHTML = `
                <div class="col-12 text-center">
                    <p class="text-muted">No alumni data found for the selected year.</p>
                </div>
            `;
            return;
        }
        data.forEach(alumni => {
            const card = document.createElement('div');
            card.className = 'col-md-4 col-sm-6';
            card.innerHTML = `
                <div class="alumni-card">
                    <h3 class="alumni-name">${alumni.name}</h3>
                    <div class="alumni-info">
                        <p class="alumni-location">
                            <i class="fas fa-map-marker-alt"></i> ${alumni.location}
                        </p>
                        <div class="alumni-class">
                            <i class="fas fa-graduation-cap"></i> ${alumni.class}
                        </div>
                        ${alumni.subClass ? `<div class="alumni-class mt-2">
                            <i class="fas fa-book"></i> ${alumni.subClass}
                        </div>` : ''}
                    </div>
                </div>
            `;
            alumniList.appendChild(card);
        });
    }

    // Function to fetch alumni data
    async function fetchAlumniData(year) {
        try {
            loading.classList.remove('d-none');
            const response = await fetch(`/api/alumni?year=${year}`);
            if (!response.ok) throw new Error('Failed to fetch alumni data');
            alumniData = await response.json();
            displayAlumni(alumniData);
        } catch (error) {
            console.error('Error fetching alumni data:', error);
            alumniList.innerHTML = `
                <div class="col-12 text-center">
                    <p class="text-danger">Error loading alumni data. Please try again later.</p>
                </div>
            `;
        } finally {
            loading.classList.add('d-none');
        }
    }

    // Function to handle search
    function handleSearch() {
        const searchTerm = searchInput.value.toLowerCase();
        const filteredData = alumniData.filter(alumni => 
            alumni.name.toLowerCase().includes(searchTerm) ||
            alumni.location.toLowerCase().includes(searchTerm) ||
            alumni.class.toLowerCase().includes(searchTerm) ||
            (alumni.subClass && alumni.subClass.toLowerCase().includes(searchTerm))
        );
        displayAlumni(filteredData);
    }

    // Function to trigger scraping
    async function triggerScraping() {
        const selectedYear = yearSelect.value;
        if (!selectedYear) {
            alert('Please select a year first');
            return;
        }

        try {
            loading.classList.remove('d-none');
            scrapeBtn.disabled = true;
            const response = await fetch(`/scrape?year=${selectedYear}`);
            if (!response.ok) throw new Error('Failed to scrape data');
            const result = await response.json();
            if (result.success) {
                alumniData = result.data;
                displayAlumni(alumniData);
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('Error during scraping:', error);
            alert('Error updating alumni data. Please try again later.');
        } finally {
            loading.classList.add('d-none');
            scrapeBtn.disabled = false;
        }
    }

    // Event listeners
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    scrapeBtn.addEventListener('click', triggerScraping);
    yearSelect.addEventListener('change', () => {
        const selectedYear = yearSelect.value;
        if (selectedYear) {
            fetchAlumniData(selectedYear);
        }
    });

    // Initialize
    populateYearDropdown();
}); 