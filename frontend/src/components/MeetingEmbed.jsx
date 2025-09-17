import { useEffect, useRef, useState } from "react";
import axios from "axios";
import ZoomMtgEmbedded from "@zoom/meetingsdk/embedded";

function MeetingEmbed({ meetingData, role = 0, userName = "Student User" }) {
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [meetingJoined, setMeetingJoined] = useState(false);
  const mountRef = useRef(false);
  const meetingSDKElement = useRef(null);

  useEffect(() => {
    // Prevent multiple initializations
    if (mountRef.current || !meetingData?.id) return;
    mountRef.current = true;

    const initializeAndJoinMeeting = async () => {
      setLoading(true);
      setError(null);

      try {
        console.log("🚀 Initializing Zoom Meeting SDK (Component View)...");
        
        // Create client using Component View
        const zoomClient = ZoomMtgEmbedded.createClient();
        setClient(zoomClient);

        // Initialize client with Component View
        await zoomClient.init({
          zoomAppRoot: meetingSDKElement.current,
          language: 'en-US',
          patchJsMedia: true,
          leaveOnPageUnload: true,
          isSupportAV: true,
          screenShare: true,
          videoDrag: true,
          shareOnSecondaryBrowser: true
        });

        console.log("✅ SDK initialized successfully");

        // Get signature from backend
        const signatureResponse = await axios.post("http://localhost:5000/api/get-signature", {
          meetingNumber: meetingData.id,
          role: role
        });

        const { signature, sdkKey } = signatureResponse.data;
        console.log("✅ Signature received");

        // Join meeting using Component View
        const joinParams = {
          signature: signature,
          sdkKey: sdkKey,
          meetingNumber: meetingData.id,
          password: meetingData.password || "",
          userName: userName,
          userEmail: "",
          // Optional parameters
          // tk: "", // registrant token if required
          // zak: "" // Zoom Access Key if needed
        };

        console.log("🔗 Joining meeting with params:", {
          meetingNumber: joinParams.meetingNumber,
          userName: joinParams.userName,
          hasPassword: !!joinParams.password,
          role: role === 1 ? 'Host' : 'Participant'
        });

        await zoomClient.join(joinParams);
        console.log("✅ Successfully joined meeting");
        setMeetingJoined(true);
        
        // Add event listeners
        zoomClient.on('connection-change', (payload) => {
          console.log('Connection status:', payload.state);
          if (payload.state === 'Closed') {
            setMeetingJoined(false);
          }
        });

        zoomClient.on('user-added', (payload) => {
          console.log('User joined:', payload);
        });

        zoomClient.on('user-removed', (payload) => {
          console.log('User left:', payload);
        });
        
      } catch (err) {
        console.error("❌ Meeting error:", err);
        console.error("Error details:", {
          message: err.message,
          type: err.type,
          reason: err.reason,
          errorCode: err.errorCode
        });
        setError(err.message || err.reason || "Failed to join meeting");
      } finally {
        setLoading(false);
      }
    };

    initializeAndJoinMeeting();

    // Cleanup function
    return () => {
      if (client) {
        console.log("🧹 Cleaning up SDK client");
        client.leave().catch(console.error);
      }
    };
  }, [meetingData?.id, role, userName]);

  const leaveMeeting = async () => {
    if (client) {
      try {
        await client.leave();
        setMeetingJoined(false);
        console.log("✅ Left meeting successfully");
      } catch (error) {
        console.error("❌ Error leaving meeting:", error);
      }
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '400px',
        flexDirection: 'column',
        backgroundColor: '#f8fafc',
        border: '2px dashed #e2e8f0',
        borderRadius: '8px'
      }}>
        <div style={{ fontSize: '18px', marginBottom: '10px' }}>🔄 Loading Zoom Meeting...</div>
        <div style={{ fontSize: '14px', color: '#666' }}>
          Meeting ID: {meetingData?.id} | Role: {role === 1 ? 'Host' : 'Participant'}
        </div>
        <div style={{ marginTop: '10px', fontSize: '12px', color: '#999' }}>
          Initializing SDK and joining meeting...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        padding: '20px',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '8px',
        color: '#dc2626'
      }}>
        <h3>❌ Meeting Error</h3>
        <p>{error}</p>
        <div style={{ marginTop: '15px' }}>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '8px 16px',
              backgroundColor: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              marginRight: '10px'
            }}
          >
            Retry
          </button>
          <button
            onClick={() => setError(null)}
            style={{
              padding: '8px 16px',
              backgroundColor: '#6b7280',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Dismiss
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        marginBottom: '15px',
        padding: '12px',
        backgroundColor: '#f0f9ff',
        border: '1px solid #bae6fd',
        borderRadius: '6px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h3 style={{ margin: '0 0 5px 0' }}>📹 Zoom Meeting Room</h3>
          <div style={{ fontSize: '14px', color: '#666' }}>
            Meeting ID: {meetingData?.id} | {role === 1 ? '👑 Host' : '👤 Participant'} |
            Status: {meetingJoined ? '✅ Connected' : '🔄 Connecting'}
          </div>
        </div>
        
        {meetingJoined && (
          <button
            onClick={leaveMeeting}
            style={{
              padding: '8px 16px',
              backgroundColor: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            🚪 Leave Meeting
          </button>
        )}
      </div>
      
      {/* Zoom Meeting SDK will render here */}
      <div
        id="meetingSDKElement"
        ref={meetingSDKElement}
        style={{
          width: '100%',
          height: '600px',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          overflow: 'hidden',
          backgroundColor: '#000'
        }}
      >
        {!meetingJoined && !loading && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: '#9ca3af',
            backgroundColor: '#1f2937'
          }}>
            🎥 Meeting will appear here once connected
          </div>
        )}
      </div>
      
      {meetingJoined && (
        <div style={{
          marginTop: '10px',
          padding: '10px',
          backgroundColor: '#ecfdf5',
          border: '1px solid #a7f3d0',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#065f46'
        }}>
          ✅ You're now connected to the meeting. Use the controls within the meeting window to manage audio, video, and screen sharing.
        </div>
      )}
    </div>
  );
}

export default MeetingEmbed;


