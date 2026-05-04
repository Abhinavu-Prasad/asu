import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import AnalogClock from './Clock';

const INITIAL_USERS = {
  'teacher1': { id: 999, username: 'teacher1', password: 'password', role: 'teacher', name: 'Dr. Smith' },
  'student1': { id: 1, username: 'student1', password: 'password', role: 'student', name: 'Alice' }
};

const INITIAL_TESTS = [
  { id: 1, title: 'Python Basics', date: '2026-05-10', durationMinutes: 60, question: 'Write a python function to reverse a string.' }
];

export default function App() {
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('cognito_users_v3');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });
  const [tests, setTests] = useState(() => {
    const saved = localStorage.getItem('cognito_tests');
    return saved ? JSON.parse(saved) : INITIAL_TESTS;
  });
  const [submissions, setSubmissions] = useState(() => {
    const saved = localStorage.getItem('cognito_submissions');
    return saved ? JSON.parse(saved) : [];
  });

  const [currentUser, setCurrentUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('login'); // login, studentDash, teacherDash, aiChat, teacherTests
  const [activeRoleToggle, setActiveRoleToggle] = useState('student'); // student, teacher

  // Local Storage Sync
  useEffect(() => { localStorage.setItem('cognito_users_v3', JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem('cognito_tests', JSON.stringify(tests)); }, [tests]);
  useEffect(() => { localStorage.setItem('cognito_submissions', JSON.stringify(submissions)); }, [submissions]);

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentPage('login');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'login': return <LoginPage users={users} setUsers={setUsers} setCurrentUser={setCurrentUser} setCurrentPage={setCurrentPage} activeRoleToggle={activeRoleToggle} setActiveRoleToggle={setActiveRoleToggle} />;
      case 'studentDash': return <StudentDashboard currentUser={currentUser} tests={tests} submissions={submissions} setCurrentPage={setCurrentPage} onLogout={handleLogout} />;
      case 'teacherDash': return <TeacherDashboard currentUser={currentUser} tests={tests} setTests={setTests} setCurrentPage={setCurrentPage} onLogout={handleLogout} />;
      case 'aiChat': return <AiChatPage currentUser={currentUser} tests={tests} submissions={submissions} setSubmissions={setSubmissions} setCurrentPage={setCurrentPage} />;
      case 'teacherTests': return <TeacherTestsDashboard tests={tests} submissions={submissions} setSubmissions={setSubmissions} setCurrentPage={setCurrentPage} users={users} />;
      default: return <LoginPage />;
    }
  };

  return (
    <div className="app-container">
      <div className="content-wrapper">
        {renderPage()}
      </div>
    </div>
  );
}

function LoginPage({ users, setUsers, setCurrentUser, setCurrentPage, activeRoleToggle, setActiveRoleToggle }) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    if (!username || !password) return;

    if (isLoginMode) {
      const userRecord = users[username];
      if (userRecord && userRecord.password === password && userRecord.role === activeRoleToggle) {
        setCurrentUser(userRecord);
        setCurrentPage(activeRoleToggle === 'student' ? 'studentDash' : 'teacherDash');
      } else {
        alert("Invalid username, password, or role.");
      }
    } else {
      if (users[username]) {
        alert("Username already exists");
        return;
      }
      try {
        const response = await fetch('http://localhost:8000/users/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username, major: "General" })
        });
        const data = await response.json(); // May fail if backend is off, mock if needed
        const newId = data.id || Date.now();
        setUsers({ ...users, [username]: { id: newId, username, password, role: 'student', name } });
        alert("Signup successful! You can now log in.");
        setIsLoginMode(true);
      } catch (err) {
        // Fallback for UI MVP without backend
        setUsers({ ...users, [username]: { id: Date.now(), username, password, role: 'student', name } });
        alert("Signup successful (Offline Mode).");
        setIsLoginMode(true);
      }
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleAuth} className="auth-card">
        <div className="auth-header">
          <h1>Cognito Access</h1>
        </div>

        <div className="auth-toggle">
          <button type="button" className={`auth-toggle-btn ${activeRoleToggle === 'student' ? 'active' : ''}`} onClick={() => { setActiveRoleToggle('student'); setIsLoginMode(true); }}>Student</button>
          <button type="button" className={`auth-toggle-btn ${activeRoleToggle === 'teacher' ? 'active' : ''}`} onClick={() => { setActiveRoleToggle('teacher'); setIsLoginMode(true); }}>Teacher</button>
        </div>

        {!isLoginMode && activeRoleToggle === 'student' && (
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" value={name} onChange={e => setName(e.target.value)} required />
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Username</label>
          <input className="form-input" value={username} onChange={e => setUsername(e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <input type="password" className="form-input" value={password} onChange={e => setPassword(e.target.value)} required />
        </div>

        <button type="submit" className="btn-primary">
          {isLoginMode ? 'Sign In' : 'Sign Up'}
        </button>

        {activeRoleToggle === 'student' && (
          <div className="auth-footer">
            {isLoginMode ? "Don't have an account?" : "Already have an account?"}
            <button type="button" onClick={() => setIsLoginMode(!isLoginMode)}>
              {isLoginMode ? 'Sign Up' : 'Log In'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

function StudentDashboard({ currentUser, tests, submissions, setCurrentPage, onLogout }) {
  const getStatus = (testId) => {
    const sub = submissions.find(s => s.testId === testId && s.studentId === currentUser.id);
    if (!sub) return 'unfinished';
    return sub.status; // pending, passed, failed
  };

  const handleTestClick = (testId) => {
    if (getStatus(testId) === 'unfinished') {
      localStorage.setItem('active_test_id', testId);
      setCurrentPage('aiChat');
    }
  };

  return (
    <div style={{display: 'flex', flexDirection: 'column', flex: 1}}>
      <header className="dashboard-header">
        <div>
          <h2>Welcome back, {currentUser.name}</h2>
          <p>Student Dashboard</p>
        </div>
        <button onClick={onLogout} className="btn-outline">Logout</button>
      </header>

      <main className="dashboard-content">
        <h3 className="section-title">Upcoming Tests & Sessions</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Test Title</th>
              <th>Duration</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {tests.map(test => {
              const status = getStatus(test.id);
              return (
                <tr key={test.id} onClick={() => handleTestClick(test.id)} className={status === 'unfinished' ? 'clickable-row' : ''}>
                  <td>{test.date}</td>
                  <td>{test.title}</td>
                  <td>{test.durationMinutes} mins</td>
                  <td><span className={`status-badge status-${status}`}>{status}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </main>
    </div>
  );
}

function TeacherDashboard({ currentUser, tests, setTests, setCurrentPage, onLogout }) {
  const [showModal, setShowModal] = useState(false);
  const [newTest, setNewTest] = useState({ title: '', date: '', durationMinutes: 60, question: '' });

  const handleAddTest = (e) => {
    e.preventDefault();
    setTests([...tests, { ...newTest, id: Date.now() }]);
    setShowModal(false);
    setNewTest({ title: '', date: '', durationMinutes: 60, question: '' });
  };

  return (
    <div style={{display: 'flex', flexDirection: 'column', flex: 1}}>
      <header className="dashboard-header">
        <div>
          <h2>Welcome back, {currentUser.name}</h2>
          <p>Teacher Dashboard</p>
        </div>
        <div className="dashboard-actions">
          <button onClick={() => setCurrentPage('teacherTests')} className="btn-outline">View Submissions</button>
          <button onClick={() => setShowModal(true)} className="btn-primary" style={{width: 'auto'}}>Add Session/Test</button>
          <button onClick={onLogout} className="btn-outline">Logout</button>
        </div>
      </header>

      <main className="dashboard-content">
        <h3 className="section-title">All Tests & Sessions</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Test Title</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            {tests.map(test => (
              <tr key={test.id}>
                <td>{test.date}</td>
                <td>{test.title}</td>
                <td>{test.durationMinutes} mins</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">Create New Test Session</h3>
            <form onSubmit={handleAddTest}>
              <div className="form-group mb-2">
                <label className="form-label">Title</label>
                <input className="form-input" value={newTest.title} onChange={e => setNewTest({...newTest, title: e.target.value})} required />
              </div>
              <div className="form-group mb-2">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={newTest.date} onChange={e => setNewTest({...newTest, date: e.target.value})} required />
              </div>
              <div className="form-group mb-2">
                <label className="form-label">Duration (minutes)</label>
                <input type="number" className="form-input" value={newTest.durationMinutes} onChange={e => setNewTest({...newTest, durationMinutes: parseInt(e.target.value)})} required />
              </div>
              <div className="form-group mb-2">
                <label className="form-label">Question / Prompt</label>
                <textarea className="form-input" rows="3" value={newTest.question} onChange={e => setNewTest({...newTest, question: e.target.value})} required></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{width: 'auto'}}>Create Test</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TeacherTestsDashboard({ tests, submissions, setSubmissions, setCurrentPage, users }) {
  const [selectedSub, setSelectedSub] = useState(null);

  const getStudentName = (id) => {
    const user = Object.values(users).find(u => u.id === id);
    return user ? user.name : 'Unknown';
  };

  const getTestTitle = (id) => {
    const test = tests.find(t => t.id === id);
    return test ? test.title : 'Unknown';
  };

  const handleMark = (status) => {
    setSubmissions(submissions.map(s => s.id === selectedSub.id ? { ...s, status } : s));
    setSelectedSub(null);
  };

  return (
    <div style={{display: 'flex', flexDirection: 'column', flex: 1}}>
      <header className="dashboard-header">
        <div>
          <h2>Test Dashboard</h2>
          <p>Review and Grade Submissions</p>
        </div>
        <button onClick={() => setCurrentPage('teacherDash')} className="btn-outline">Back to Dashboard</button>
      </header>

      <main className="dashboard-content">
        <h3 className="section-title">Student Submissions</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Test Title</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map(sub => (
              <tr key={sub.id} onClick={() => setSelectedSub(sub)} className="clickable-row">
                <td>{getStudentName(sub.studentId)}</td>
                <td>{getTestTitle(sub.testId)}</td>
                <td><span className={`status-badge status-${sub.status}`}>{sub.status}</span></td>
              </tr>
            ))}
            {submissions.length === 0 && (
              <tr><td colSpan="3">No submissions yet.</td></tr>
            )}
          </tbody>
        </table>
      </main>

      {selectedSub && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">Evaluate Submission</h3>
            <div className="mb-2"><strong>Student:</strong> {getStudentName(selectedSub.studentId)}</div>
            <div className="mb-2"><strong>Test:</strong> {getTestTitle(selectedSub.testId)}</div>
            <div className="form-group mb-2">
              <label className="form-label">Answer:</label>
              <textarea className="form-input" rows="8" readOnly value={selectedSub.content}></textarea>
            </div>
            <div className="modal-actions">
              <button className="btn-outline" onClick={() => setSelectedSub(null)}>Close</button>
              <button className="btn-danger" onClick={() => handleMark('failed')}>Mark Fail</button>
              <button className="btn-primary" style={{width: 'auto'}} onClick={() => handleMark('passed')}>Mark Pass</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AiChatPage({ currentUser, tests, submissions, setSubmissions, setCurrentPage }) {
  const activeTestId = parseInt(localStorage.getItem('active_test_id'));
  const test = tests.find(t => t.id === activeTestId);
  const [timeLeft, setTimeLeft] = useState(test ? test.durationMinutes * 60 : 0);
  const [editorContent, setEditorContent] = useState('');

  // AI Chat State (Preserved logic)
  const [messages, setMessages] = useState([{ sender: 'ai', text: 'Welcome to Cognito AI. How can I assist you with this test?' }]);
  const [inputValue, setInputValue] = useState('');
  const [isGatekeeperActive, setIsGatekeeperActive] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [originalPrompt, setOriginalPrompt] = useState('');
  const [prereqQuestion, setPrereqQuestion] = useState('');
  const [triesRemaining, setTriesRemaining] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    // Request full screen
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => console.log(err));
      }
    } catch(e) {}
    
    // Timer
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleSubmitTest(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages]);

  const handleSubmitTest = (autoSubmit = false) => {
    if (!autoSubmit) {
      if (!window.confirm("Are you sure you want to submit your test?")) return;
    }
    const newSub = {
      id: Date.now(),
      testId: test.id,
      studentId: currentUser.id,
      content: editorContent,
      status: 'pending'
    };
    setSubmissions([...submissions, newSub]);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(e => console.log(e));
    }
    setCurrentPage('studentDash');
  };

  const handleSendAI = async () => {
    if (!inputValue.trim()) return;
    const userInput = inputValue;
    const newMessages = [...messages, { sender: 'user', text: userInput }];
    setMessages(newMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      if (isGatekeeperActive) {
        const res = await fetch('http://localhost:8000/answer/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: currentUser.id, session_id: sessionId,
            prerequisite_question: prereqQuestion, student_answer: userInput, original_prompt: originalPrompt
          })
        });
        const data = await res.json();
        if (data.status === 'success') {
          setMessages([...newMessages, { sender: 'ai', text: data.feedback }, { sender: 'ai', text: data.solution }]);
          setIsGatekeeperActive(false);
        } else {
          setMessages([...newMessages, { sender: 'ai', text: data.feedback, error: true }]);
          if (data.tries_remaining === 0) setIsGatekeeperActive(false);
        }
      } else {
        const res = await fetch('http://localhost:8000/prompt/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: currentUser.id, prompt: userInput, topic: `Core concepts of: ${test.title}. The test question is: ${test.question}` })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail);
        setSessionId(data.session_id);
        setPrereqQuestion(data.prerequisite_question);
        setOriginalPrompt(userInput);
        setIsGatekeeperActive(true);
        setMessages([...newMessages, { sender: 'ai', text: data.prerequisite_question, isGatekeeper: true }]);
      }
    } catch (e) {
      // Fallback if backend is not running
      setMessages([...newMessages, { sender: 'ai', text: 'Simulated AI Response (Backend offline).', error: true }]);
    }
    setIsLoading(false);
  };

  const formatTime = (s) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;

  if (!test) return <div>Test not found</div>;

  return (
    <div style={{display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0}}>
      <header className="dashboard-header" style={{marginBottom: '16px'}}>
        <div>
          <h2>{test.title}</h2>
          <p style={{color: 'var(--color-warning)', fontWeight: 600}}>Time Remaining: {formatTime(timeLeft)}</p>
        </div>
        <div className="dashboard-actions">
          <AnalogClock />
          <button onClick={() => handleSubmitTest(false)} className="btn-primary" style={{width: 'auto'}}>Submit Test</button>
        </div>
      </header>

      <div className="ai-chat-layout">
        <div className="editor-pane">
          <div className="editor-header">
            <strong>Code Editor / Answer Space</strong>
            <span style={{fontSize: '14px', color: 'var(--color-text-muted)'}}>3/5 Viewport</span>
          </div>
          <div style={{padding: '16px', background: 'rgba(0,0,0,0.1)', borderBottom: '1px solid var(--color-border)'}}>
            <p style={{fontWeight: 600}}>Question: {test.question}</p>
          </div>
          <textarea 
            className="editor-textarea" 
            value={editorContent} 
            onChange={e => setEditorContent(e.target.value)} 
            placeholder="Write your answer here..."
          ></textarea>
        </div>

        <div className="chat-pane">
          <div className="editor-header">
            <strong>AI Assistant</strong>
            <span style={{fontSize: '14px', color: 'var(--color-text-muted)'}}>2/5 Viewport</span>
          </div>
          <div className="chat-history">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-message ${msg.sender} ${msg.isGatekeeper ? 'gatekeeper' : ''} ${msg.error ? 'error' : ''}`}>
                <div className="message-bubble">
                  {msg.isGatekeeper && <div className="gatekeeper-label">Gatekeeper Intercept</div>}
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && <div className="chat-message ai"><div className="message-bubble">...</div></div>}
            <div ref={chatEndRef} />
          </div>
          <div className="chat-input-area">
            <textarea 
              className="chat-input" 
              rows="1" 
              value={inputValue} 
              onChange={e => setInputValue(e.target.value)} 
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendAI(); } }}
              placeholder={isGatekeeperActive ? "Answer prerequisite..." : "Ask AI..."}
            />
            <button className="chat-send-btn" onClick={handleSendAI} disabled={isLoading || !inputValue.trim()}>Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
