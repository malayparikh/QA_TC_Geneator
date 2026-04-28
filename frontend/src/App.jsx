import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

const providerModels = {
  openai: [{ id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }, { id: 'gpt-4', name: 'GPT-4' }, { id: 'gpt-4o', name: 'GPT-4o' }],
  gemini: [{ id: 'gemini-1.5-flash-latest', name: 'Gemini 1.5 Flash' }, { id: 'gemini-1.5-pro-latest', name: 'Gemini 1.5 Pro' }],
  groq: [
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B (Versatile)' }, 
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B (Instant)' },
    { id: 'qwen3-32b', name: 'Qwen 3 32B' }
  ],
  ollama: [{ id: 'phi3', name: 'Phi-3' }, { id: 'mistral:latest', name: 'Mistral' }, { id: 'llama3', name: 'Llama 3' }]
};

function App() {
  // Jira State
  const [ticketId, setTicketId] = useState('');
  const [jiraData, setJiraData] = useState({ title: '', description: '', acceptanceCriteria: '' });
  const [editableContent, setEditableContent] = useState('');
  
  // App State
  const [selectedProvider, setSelectedProvider] = useState('ollama');
  const [selectedModel, setSelectedModel] = useState('phi3');
  const [generatedTestCases, setGeneratedTestCases] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFetchingJira, setIsFetchingJira] = useState(false);
  const [isCreatingDefect, setIsCreatingDefect] = useState(false);
  const [isGeneratingDefect, setIsGeneratingDefect] = useState(false);

  // Defect Form State
  const [defectForm, setDefectForm] = useState({
    summary: '',
    description: '',
    steps: '',
    expectedResult: '',
    actualResult: '',
    severity: 'Medium',
    priority: 'Medium',
    projectKey: ''
  });

  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState({
    openaiKey: '', openaiModel: 'gpt-3.5-turbo',
    geminiKey: '',
    groqKey: '',
    ollamaModel: 'phi3',
    jiraDomain: '', jiraEmail: '', jiraToken: ''
  });

  useEffect(() => {
    const savedConfig = localStorage.getItem('qa_assistant_config');
    if (savedConfig) {
      const parsed = JSON.parse(savedConfig);
      setConfig(prev => ({ ...prev, ...parsed }));
    }
  }, []);

  const handleSaveSettings = (newConfig) => {
    setConfig(newConfig);
    localStorage.setItem('qa_assistant_config', JSON.stringify(newConfig));
    setShowSettings(false);
  };

  const fetchJiraTicket = async () => {
    if (!ticketId) return alert('Please enter a Jira Ticket ID');
    setIsFetchingJira(true);
    try {
      const response = await axios.post('http://localhost:5000/api/jira/fetch', {
        ticketId,
        domain: config.jiraDomain,
        email: config.jiraEmail,
        apiToken: config.jiraToken
      });
      setJiraData(response.data);
      const content = `Title: ${response.data.title}\n\nDescription: ${response.data.description}\n\nAcceptance Criteria: ${response.data.acceptanceCriteria}`;
      setEditableContent(content);
    } catch (error) {
      alert('Error fetching Jira ticket: ' + (error.response?.data?.details || error.message));
    } finally {
      setIsFetchingJira(false);
    }
  };

  const generateTestCases = async () => {
    if (!editableContent) return alert('Please provide Jira content');
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/api/generate', {
        jiraContent: editableContent,
        selectedModel,
        provider: selectedProvider,
        apiKeys: {
          openai: config.openaiKey,
          gemini: config.geminiKey,
          groq: config.groqKey
        }
      });
      setGeneratedTestCases(response.data.response);
    } catch (error) {
      alert('Error generating test cases: ' + (error.response?.data?.details || error.message));
    } finally {
      setLoading(false);
    }
  };

  const generateDefectAI = async () => {
    if (!editableContent) return alert('Please provide context (Jira Story) to generate a defect from');
    setIsGeneratingDefect(true);
    try {
      const defectPrompt = `Act as QA Engineer. Create a bug report from below Jira story context. 
      The bug should be a logical functional failure related to the requirements.
      Output in JSON format with fields: summary, steps, expectedResult, actualResult, description.
      Keep it short and structured.`;
      
      const response = await axios.post('http://localhost:5000/api/generate', {
        jiraContent: `CONTEXT:\n${editableContent}\n\nPROMPT:\n${defectPrompt}`,
        selectedModel,
        provider: selectedProvider,
        apiKeys: {
          openai: config.openaiKey,
          gemini: config.geminiKey,
          groq: config.groqKey
        }
      });

      // Try to parse JSON from AI response
      const text = response.data.response;
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const data = JSON.parse(jsonMatch[0]);
          setDefectForm(prev => ({ ...prev, ...data }));
        } else {
          setDefectForm(prev => ({ ...prev, description: text }));
        }
      } catch (e) {
        setDefectForm(prev => ({ ...prev, description: text }));
      }
    } catch (error) {
      alert('Error generating defect: ' + error.message);
    } finally {
      setIsGeneratingDefect(false);
    }
  };

  const createJiraDefect = async () => {
    if (!defectForm.summary || !defectForm.projectKey) {
      return alert('Please provide Summary and Project Key');
    }
    setIsCreatingDefect(true);
    try {
      const response = await axios.post('http://localhost:5000/api/jira/defect', {
        ...defectForm,
        domain: config.jiraDomain,
        email: config.jiraEmail,
        apiToken: config.jiraToken
      });
      alert(`Defect created successfully! Ticket: ${response.data.key}`);
    } catch (error) {
      alert('Error creating defect: ' + (error.response?.data?.details || error.message));
    } finally {
      setIsCreatingDefect(false);
    }
  };

  return (
    <div className="app-wrapper">
      <header className="main-header">
        <div className="logo-section">
          <div className="status-dot"></div>
          <h1>Senior QA AI Assistant</h1>
        </div>
        <div className="header-actions">
          <select 
            className="provider-select"
            value={selectedProvider} 
            onChange={(e) => {
              setSelectedProvider(e.target.value);
              setSelectedModel(providerModels[e.target.value][0].id);
            }}
          >
            <option value="openai">OpenAI (ChatGPT)</option>
            <option value="gemini">Gemini</option>
            <option value="groq">Groq</option>
            <option value="ollama">Ollama (Local)</option>
          </select>

          <select 
            className="model-select"
            value={selectedModel} 
            onChange={(e) => setSelectedModel(e.target.value)}
          >
            {providerModels[selectedProvider].map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>

          <button className="icon-btn" onClick={() => setShowSettings(true)} title="Settings">
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
            </svg>
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="input-section">
          <div className="jira-fetcher">
            <input 
              type="text" 
              placeholder="Jira Ticket ID (e.g. PROJ-123)" 
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
            />
            <button onClick={fetchJiraTicket} disabled={isFetchingJira}>
              {isFetchingJira ? 'Fetching...' : 'Fetch Jira Ticket'}
            </button>
          </div>

          <div className="jira-editor">
            <div className="label-row">
              <label>Jira Content (Editable)</label>
              <span>Verify summary, description, and AC before generating</span>
            </div>
            <textarea 
              value={editableContent}
              onChange={(e) => setEditableContent(e.target.value)}
              placeholder="Jira data will appear here..."
            />
            <button className="generate-btn" onClick={generateTestCases} disabled={loading}>
              {loading ? 'Generating...' : 'Generate Test Cases'}
            </button>
          </div>
        </section>

        <section className="output-section">
          <div className="tabs-header">
            <button className="tab-btn active">Test Cases</button>
          </div>
          <div className="test-cases-display">
            {generatedTestCases ? (
              <pre>{generatedTestCases}</pre>
            ) : (
              <div className="empty-state">No test cases generated yet.</div>
            )}
          </div>
        </section>

        <section className="defect-section">
          <div className="label-row">
            <label>Create Defect (Jira)</label>
            <button 
              className="ai-action-btn" 
              onClick={generateDefectAI} 
              disabled={isGeneratingDefect}
            >
              {isGeneratingDefect ? 'Generating...' : '✨ Generate Defect using AI'}
            </button>
          </div>
          
          <div className="defect-form">
            <div className="form-row">
              <input 
                type="text" 
                placeholder="Project Key (e.g. PROJ)" 
                value={defectForm.projectKey}
                onChange={e => setDefectForm({...defectForm, projectKey: e.target.value})}
              />
              <select 
                value={defectForm.priority}
                onChange={e => setDefectForm({...defectForm, priority: e.target.value})}
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
                <option value="Highest">Highest Priority</option>
              </select>
            </div>

            <input 
              type="text" 
              className="full-width"
              placeholder="Defect Summary" 
              value={defectForm.summary}
              onChange={e => setDefectForm({...defectForm, summary: e.target.value})}
            />

            <textarea 
              placeholder="Description"
              value={defectForm.description}
              onChange={e => setDefectForm({...defectForm, description: e.target.value})}
            />

            <div className="form-grid">
              <textarea 
                placeholder="Steps to Reproduce"
                value={defectForm.steps}
                onChange={e => setDefectForm({...defectForm, steps: e.target.value})}
              />
              <textarea 
                placeholder="Expected Result"
                value={defectForm.expectedResult}
                onChange={e => setDefectForm({...defectForm, expectedResult: e.target.value})}
              />
              <textarea 
                placeholder="Actual Result"
                value={defectForm.actualResult}
                onChange={e => setDefectForm({...defectForm, actualResult: e.target.value})}
              />
              <div className="field-group">
                <label>Severity</label>
                <select 
                  value={defectForm.severity}
                  onChange={e => setDefectForm({...defectForm, severity: e.target.value})}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
            </div>

            <button 
              className="create-defect-btn" 
              onClick={createJiraDefect} 
              disabled={isCreatingDefect}
            >
              {isCreatingDefect ? 'Creating...' : 'Create Defect in Jira'}
            </button>
          </div>
        </section>
      </main>

      {showSettings && (
        <SettingsModal 
          currentConfig={config} 
          onSave={handleSaveSettings} 
          onClose={() => setShowSettings(false)} 
        />
      )}
    </div>
  );
}

function SettingsModal({ currentConfig, onSave, onClose }) {
  const [temp, setTemp] = useState(currentConfig);

  return (
    <div className="modal-overlay">
      <div className="modal-content settings-panel">
        <h2>Configuration</h2>
        
        <div className="settings-grid">
          <div className="config-group">
            <h3>Jira Settings</h3>
            <label>Email</label>
            <input value={temp.jiraEmail} onChange={e => setTemp({...temp, jiraEmail: e.target.value})} placeholder="email@company.com" />
            <label>API Token</label>
            <input type="password" value={temp.jiraToken} onChange={e => setTemp({...temp, jiraToken: e.target.value})} />
            <label>Domain</label>
            <div className="input-with-suffix">
              <input value={temp.jiraDomain} onChange={e => setTemp({...temp, jiraDomain: e.target.value})} placeholder="company" />
              <span>.atlassian.net</span>
            </div>
          </div>

          <div className="config-group">
            <h3>AI API Keys</h3>
            <label>OpenAI Key</label>
            <input type="password" value={temp.openaiKey} onChange={e => setTemp({...temp, openaiKey: e.target.value})} />
            <label>Gemini Key</label>
            <input type="password" value={temp.geminiKey} onChange={e => setTemp({...temp, geminiKey: e.target.value})} />
            <label>Groq Key</label>
            <input type="password" value={temp.groqKey} onChange={e => setTemp({...temp, groqKey: e.target.value})} />
          </div>
        </div>

        <div className="modal-footer">
          <button className="cancel-link" onClick={onClose}>Cancel</button>
          <button className="save-btn" onClick={() => onSave(temp)}>Save Configuration</button>
        </div>
      </div>
    </div>
  );
}

export default App;
