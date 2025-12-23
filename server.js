const express = require('express');
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// Serve static files from the public directory
app.use(express.static('public'));

const config = {
    url: 'https://alumni.uohyd.ac.in/members',
    credentials: {
        email: '23mcce13@uohyd.ac.in',
        password: 'Shankar@8168'
    }
};

async function scrapeAlumniData(year) {
    let browser;
    try {
        // Launch browser
        browser = await puppeteer.launch({ 
            headless: false,
            defaultViewport: null,
            args: ['--start-maximized'],
            executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
        });
        const page = await browser.newPage();
        const alumniData = [];
        
        // Navigate to website
        console.log('Navigating to website...');
        await page.goto(config.url);
        console.log('Website reached successfully');
        
        // Login process
        console.log('Attempting to login...');
        await page.waitForSelector('#email');
        await page.type('#email', config.credentials.email, { delay: 100 });
        await page.click('#emailBtn');
        await page.waitForTimeout(1000);
        await page.waitForSelector('#passwordLogin');
        await page.type('#passwordLogin', config.credentials.password);
        const loginButtonSelector = '#inside-ui-view > ui-view > main > div.mdl-grid.login-size.contact-div-change.main-family > div > div > div.mdl-cell.mdl-cell--12-col-tablet.login-top-div.login-signup-padding.flexbox.mdl-cell--7-col.login-border > div > form > div:nth-child(4) > button.mdl-button.font-14.ladda-button.ladda-button-primary.mdl-js-button.mdl-button--raised.mdl-button--colored.mdl-typography--font-regular';
        await page.waitForSelector(loginButtonSelector);
        await page.click(loginButtonSelector);
        await page.waitForNavigation();
        console.log('Successfully logged in');

        // Find and click the specific year
        console.log(`Looking for year ${year}...`);
        const mainSelector = '[ng-click*="select_in_level"]';
        await page.waitForSelector(mainSelector);
        
        // Get all year elements
        const yearElements = await page.$$(mainSelector);
        let yearFound = false;
        
        // Search for the specific year
        for (const element of yearElements) {
            const title = await element.$eval('span', el => el.textContent.trim());
            if (title.includes(year)) {
                console.log(`Found year ${year}, clicking...`);
                await element.click();
                yearFound = true;
                await page.waitForTimeout(2000);
                break;
            }
        }

        if (!yearFound) {
            throw new Error(`Year ${year} not found in the list`);
        }

        // Now scrape the data for this specific year
        const childSelector = '[ng-click*="count_obj2.key"]';
        await page.waitForSelector(childSelector);
        const totalChildCards = (await page.$$(childSelector)).length;
        
        for (let j = 0; j < totalChildCards; j++) {
            await page.waitForSelector(childSelector);
            const childCards = await page.$$(childSelector);
            const childCard = childCards[j];
            const childTitle = await childCard.$eval('span', el => el.textContent.trim());
            console.log(`Clicking on: ${childTitle}`);
            await childCard.click();
            await page.waitForTimeout(2000);
            
            await page.waitForSelector('.maximize-width.border-box.padding-12');
            const memberCards = await page.$$('.maximize-width.border-box.padding-12');
            
            for (const memberCard of memberCards) {
                try {
                    const name = await memberCard.$eval('a.link-detail', el => el.textContent.trim());
                    let location = "Unknown";
                    try {
                        location = await memberCard.$eval('div.overflow-ellipsis', el => el.textContent.trim());
                    } catch (err) {
                        console.log(`Location not found for ${name}`);
                    }

                    alumniData.push({
                        name,
                        location,
                        class: year,
                        subClass: childTitle
                    });
                    console.log(`Saved: ${name}, ${location}, ${year}`);
                } catch (err) {
                    console.error(`Error processing member card: ${err.message}`);
                }
            }

            await page.goBack();
            await page.waitForTimeout(2000);
        }

        // Save data to file
        const outputPath = path.join(__dirname, 'public', `alumni_data_${year}.json`);
        fs.writeFileSync(outputPath, JSON.stringify(alumniData, null, 2));
        console.log(`Data saved to ${outputPath}`);
        return alumniData;
    } catch (error) {
        console.error('Error during scraping:', error);
        throw error;
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

// API endpoint to trigger scraping
app.get('/scrape', async (req, res) => {
    try {
        const year = req.query.year;
        if (!year) {
            return res.status(400).json({ success: false, error: 'Year parameter is required' });
        }
        const data = await scrapeAlumniData(year);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// API endpoint to get alumni data
app.get('/api/alumni', (req, res) => {
    try {
        const year = req.query.year;
        if (!year) {
            return res.status(400).json({ error: 'Year parameter is required' });
        }
        const filePath = path.join(__dirname, 'public', `alumni_data_${year}.json`);
        if (!fs.existsSync(filePath)) {
            return res.json([]);
        }
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Error reading alumni data' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT} to view the application`);
}); 