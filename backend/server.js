const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// A. GET /api/jira/:ticketId
app.post('/api/jira/fetch', async (req, res) => {
    const { ticketId, domain, email, apiToken } = req.body;

    if (!ticketId || !domain || !email || !apiToken) {
        return res.status(400).json({ error: 'Missing Jira configuration (Domain, Email, or API Token)' });
    }

    try {
        const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
        const url = `https://${domain}.atlassian.net/rest/api/3/issue/${ticketId}`;
        
        const response = await axios.get(url, {
            headers: {
                'Authorization': `Basic ${auth}`,
                'Accept': 'application/json'
            }
        });

        const issue = response.data;
        const summary = issue.fields.summary || '';
        
        // Jira description/AC often in ADF format in API v3, need to extract text
        const extractText = (node) => {
            if (!node) return '';
            if (node.text) return node.text;
            if (node.content) return node.content.map(extractText).join(' ');
            return '';
        };

        const description = extractText(issue.fields.description);
        
        // Custom field for AC often varies, usually we look for a field named 'Acceptance Criteria' 
        // For simplicity in this demo, we'll try to find any field with that name or just return description twice
        let acceptanceCriteria = "Refer to description";
        Object.keys(issue.fields).forEach(key => {
            if (key.toLowerCase().includes('criteria')) {
                acceptanceCriteria = extractText(issue.fields[key]);
            }
        });

        res.json({ title: summary, description, acceptanceCriteria });
    } catch (error) {
        console.error('Jira Fetch Error:', error.response?.data || error.message);
        res.status(500).json({ 
            error: 'Failed to fetch Jira ticket', 
            details: error.response?.data?.errorMessages?.[0] || error.message 
        });
    }
});

// B. POST /api/generate
app.post('/api/generate', async (req, res) => {
    const { jiraContent, selectedModel, provider, apiKeys = {} } = req.body;

    const systemPrompt = "Act as QA Engineer. Generate test cases from below Jira story. Include functional, negative, and boundary cases. Keep output clear and structured. Keep answer clear and short.";
    const fullPrompt = `${systemPrompt}\n\nJira Content:\n${jiraContent}`;

    try {
        if (provider === 'openai') {
            const response = await axios.post('https://api.openai.com/v1/chat/completions', {
                model: selectedModel || 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: jiraContent }
                ]
            }, {
                headers: {
                    'Authorization': `Bearer ${apiKeys.openai}`,
                    'Content-Type': 'application/json'
                }
            });
            return res.json({ response: response.data.choices[0].message.content });
        } 
        
        if (provider === 'gemini') {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel || 'gemini-1.5-flash-latest'}:generateContent?key=${apiKeys.gemini}`;
            const response = await axios.post(url, {
                contents: [{
                    role: "user",
                    parts: [{ text: fullPrompt }]
                }]
            });
            return res.json({ response: response.data.candidates[0].content.parts[0].text });
        }

        if (provider === 'groq') {
            const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
                model: selectedModel || 'llama-3.3-70b-versatile',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: jiraContent }
                ]
            }, {
                headers: {
                    'Authorization': `Bearer ${apiKeys.groq}`,
                    'Content-Type': 'application/json'
                }
            });
            return res.json({ response: response.data.choices[0].message.content });
        }

        if (provider === 'ollama') {
            const response = await axios.post('http://localhost:11434/api/generate', {
                model: selectedModel || 'phi3',
                prompt: fullPrompt,
                stream: false
            });
            return res.json({ response: response.data.response });
        }

        res.status(400).json({ error: 'Invalid provider selected' });
    } catch (error) {
        console.error(`Generation Error (${provider}):`, error.response?.data || error.message);
        const detail = error.response?.data?.error?.message || error.message;
        res.status(500).json({ error: `Failed to generate with ${provider}`, details: detail });
    }
});

// C. POST /api/jira/defect
app.post('/api/jira/defect', async (req, res) => {
    const { 
        summary, description, steps, expectedResult, actualResult, 
        severity, priority, projectKey, domain, email, apiToken 
    } = req.body;

    if (!domain || !email || !apiToken || !projectKey || !summary) {
        return res.status(400).json({ error: 'Missing required Jira configuration or Defect Summary' });
    }

    try {
        const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
        const url = `https://${domain}.atlassian.net/rest/api/3/issue`;

        // Format description for Jira API v3 (Atlassian Document Format)
        const fullDescription = `
${description}

*Steps to Reproduce:*
${steps}

*Expected Result:*
${expectedResult}

*Actual Result:*
${actualResult}

*Severity:* ${severity}
        `.trim();

        const adfDescription = {
            version: 1,
            type: "doc",
            content: [
                {
                    type: "paragraph",
                    content: [{ type: "text", text: fullDescription }]
                }
            ]
        };

        const payload = {
            fields: {
                project: { key: projectKey },
                summary: summary,
                description: adfDescription,
                issuetype: { name: "Bug" },
                priority: { name: priority || "Medium" }
            }
        };

        const response = await axios.post(url, payload, {
            headers: {
                'Authorization': `Basic ${auth}`,
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });

        res.json({ 
            success: true, 
            key: response.data.key, 
            id: response.data.id,
            url: `https://${domain}.atlassian.net/browse/${response.data.key}`
        });
    } catch (error) {
        console.error('Jira Defect Creation Error:', error.response?.data || error.message);
        res.status(500).json({ 
            error: 'Failed to create Jira defect', 
            details: error.response?.data?.errors || error.response?.data?.errorMessages?.[0] || error.message 
        });
    }
});

app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
});
