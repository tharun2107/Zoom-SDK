import { useState } from "react";
import axios from "axios";
import MeetingEmbed from "./components/MeetingEmbed";

function App() {
  const [meetingData, setMeetingData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRole, setSelectedRole] = useState(1); // Default to host

  const createMeeting = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log("🚀 Creating meeting...");
      const res = await axios.post("http://localhost:5000/api/create-meeting");
      
      console.log("✅ Meeting created:", res.data);
      setMeetingData(res.data);
    } catch (err) {
      console.error("❌ Create meeting error:", err.response?.data || err.message);
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        err.message || 
        "Failed to create meeting"
      );
    } finally {
      setLoading(false);
    }
  };

  const resetMeeting = () => {
    setMeetingData(null);
    setError(null);
  };

  const testConnection = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/health");
      alert(`Backend Status: ${response.data.status}\nEnvironment: ${response.data.environment ? 'Valid' : 'Invalid'}`);
    } catch (err) {
      alert("Backend connection failed. Make sure your backend is running on http://localhost:5000");
    }
  };

  return (
    <div style={{ 
      padding: '20px', 
      maxWidth: '1400px', 
      margin: '0 auto',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <header style={{ 
        marginBottom: '30px', 
        textAlign: 'center',
        padding: '20px',
        backgroundColor: '#f8fafc',
        borderRadius: '10px',
        border: '1px solid #e2e8f0'
      }}>
        <h1 style={{ 
          margin: '0 0 10px 0', 
          color: '#1a202c',
          fontSize: '2.5rem'
        }}>
          📚 Online Coaching Platform
        </h1>
        <p style={{ 
          color: '#718096', 
          fontSize: '18px',
          margin: '0'
        }}>
          Create instant Zoom meetings and join them directly in your browser using Meeting SDK
        </p>
        
        <button 
          onClick={testConnection}
          style={{
            marginTop: '10px',
            padding: '6px 12px',
            fontSize: '14px',
            backgroundColor: '#e2e8f0',
            color: '#4a5568',
            border: '1px solid #cbd5e0',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          🔧 Test Backend Connection
        </button>
      </header>

      {!meetingData && (
        <div style={{ 
          textAlign: 'center', 
          marginBottom: '30px',
          padding: '30px',
          backgroundColor: '#ffffff',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ marginBottom: '15px', color: '#2d3748' }}>Select Your Role:</h3>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="role"
                  value={1}
                  checked={selectedRole === 1}
                  onChange={(e) => setSelectedRole(parseInt(e.target.value))}
                  style={{ marginRight: '8px' }}
                />
                <span style={{ fontSize: '16px' }}>👑 Host/Coach</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="role"
                  value={0}
                  checked={selectedRole === 0}
                  onChange={(e) => setSelectedRole(parseInt(e.target.value))}
                  style={{ marginRight: '8px' }}
                />
                <span style={{ fontSize: '16px' }}>👤 Student/Participant</span>
              </label>
            </div>
          </div>
          
          <button 
            onClick={createMeeting}
            disabled={loading}
            style={{
              padding: '15px 30px',
              fontSize: '18px',
              backgroundColor: loading ? '#cbd5e0' : '#3182ce',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            {loading ? '🔄 Creating Meeting...' : '🎥 Create New Meeting'}
          </button>
          
          {error && (
            <div style={{ 
              marginTop: '20px',
              padding: '16px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              color: '#dc2626',
              maxWidth: '600px',
              margin: '20px auto'
            }}>
              <h4 style={{ margin: '0 0 8px 0' }}>❌ Error Creating Meeting</h4>
              <p style={{ margin: '0' }}>{error}</p>
              <button 
                onClick={() => setError(null)}
                style={{
                  padding: '6px 12px',
                  backgroundColor: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  marginTop: '10px',
                  fontSize: '14px'
                }}
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {meetingData && (
        <div>
          <div style={{ 
            marginBottom: '20px', 
            padding: '20px',
            backgroundColor: '#f0fff4',
            border: '1px solid #9ae6b4',
            borderRadius: '8px'
          }}>
            <h3 style={{ margin: '0 0 15px 0', color: '#22543d' }}>
              ✅ Meeting Created Successfully
            </h3>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '15px',
              marginBottom: '15px'
            }}>
              <div>
                <strong>Meeting ID:</strong><br />
                <code style={{ 
                  background: '#e6fffa', 
                  padding: '2px 6px', 
                  borderRadius: '3px',
                  fontSize: '16px'
                }}>
                  {meetingData.id}
                </code>
              </div>
              <div>
                <strong>Topic:</strong><br />
                {meetingData.topic}
              </div>
              {meetingData.password && (
                <div>
                  <strong>Password:</strong><br />
                  <code style={{ 
                    background: '#e6fffa', 
                    padding: '2px 6px', 
                    borderRadius: '3px'
                  }}>
                    {meetingData.password}
                  </code>
                </div>
              )}
              <div>
                <strong>Your Role:</strong><br />
                {selectedRole === 1 ? '👑 Host' : '👤 Participant'}
              </div>
            </div>
            
            <div style={{ 
              display: 'flex', 
              gap: '10px', 
              flexWrap: 'wrap',
              alignItems: 'center' 
            }}>
              <button 
                onClick={resetMeeting}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                🔄 Create New Meeting
              </button>
              
              <a 
                href={meetingData.joinUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#3182ce',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '4px',
                  fontSize: '14px'
                }}
              >
                🔗 Open in Zoom App
              </a>
              
              <span style={{ 
                fontSize: '14px', 
                color: '#666',
                fontStyle: 'italic'
              }}>
                Share the Meeting ID with students to join
              </span>
            </div>
          </div>

          {/* Meeting Embed */}
          <MeetingEmbed 
            meetingData={meetingData} 
            role={selectedRole} 
            userName={selectedRole === 1 ? "Coach/Host" : "Student"}
            key={`${meetingData.id}-${selectedRole}`}
          />
        </div>
      )}

      <footer style={{ 
        marginTop: '40px', 
        padding: '20px', 
        backgroundColor: '#f7fafc',
        borderRadius: '8px',
        fontSize: '14px',
        color: '#4a5568',
        border: '1px solid #e2e8f0'
      }}>
        <h4 style={{ margin: '0 0 15px 0', color: '#2d3748' }}>📋 How to Use:</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
          <div>
            <h5 style={{ margin: '0 0 8px 0', color: '#2d3748' }}>For Coaches:</h5>
            <ul style={{ paddingLeft: '20px', margin: '0' }}>
              <li>Select "Host/Coach" role</li>
              <li>Click "Create Meeting"</li>
              <li>Share Meeting ID with students</li>
              <li>Meeting loads directly in browser</li>
            </ul>
          </div>
          <div>
            <h5 style={{ margin: '0 0 8px 0', color: '#2d3748' }}>For Students:</h5>
            <ul style={{ paddingLeft: '20px', margin: '0' }}>
              <li>Get Meeting ID from coach</li>
              <li>Select "Student/Participant"</li>
              <li>Enter Meeting ID and join</li>
              <li>No Zoom app installation required</li>
            </ul>
          </div>
        </div>
        
        <div style={{ 
          marginTop: '15px', 
          paddingTop: '15px', 
          borderTop: '1px solid #e2e8f0',
          fontSize: '12px',
          color: '#718096'
        }}>
          <strong>Tech Stack:</strong> React + Vite, Node.js + Express, Zoom Meeting SDK v4.x, Server-to-Server OAuth
        </div>
      </footer>
    </div>
  );
}

export default App;