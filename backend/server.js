import express from "express";
import axios from "axios";
import jwt from "jsonwebtoken";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// ===== OAuth credentials (for REST API create meeting) =====
const ZOOM_ACCOUNT_ID = process.env.ZOOM_ACCOUNT_ID?.trim();
const ZOOM_CLIENT_ID = process.env.ZOOM_CLIENT_ID?.trim();
const ZOOM_CLIENT_SECRET = process.env.ZOOM_CLIENT_SECRET?.trim();

// ===== SDK credentials (for Web SDK join/signature) =====
const ZOOM_SDK_KEY = process.env.ZOOM_SDK_KEY?.trim();
const ZOOM_SDK_SECRET = process.env.ZOOM_SDK_SECRET?.trim();

//-----------------------------------------------------
// Helper: Validate environment variables
//-----------------------------------------------------
function validateEnvironment() {
  const missing = [];
  
  if (!ZOOM_ACCOUNT_ID) missing.push('ZOOM_ACCOUNT_ID');
  if (!ZOOM_CLIENT_ID) missing.push('ZOOM_CLIENT_ID');
  if (!ZOOM_CLIENT_SECRET) missing.push('ZOOM_CLIENT_SECRET');
  if (!ZOOM_SDK_KEY) missing.push('ZOOM_SDK_KEY');
  if (!ZOOM_SDK_SECRET) missing.push('ZOOM_SDK_SECRET');
  
  if (missing.length > 0) {
    console.error('❌ Missing environment variables:', missing.join(', '));
    return false;
  }
  
  // Check credential format
  if (ZOOM_ACCOUNT_ID.length < 10 || ZOOM_ACCOUNT_ID.length > 30) {
    console.error('❌ Invalid ZOOM_ACCOUNT_ID format');
    return false;
  }
  
  if (ZOOM_CLIENT_ID.length < 10 || ZOOM_CLIENT_ID.length > 25) {
    console.error('❌ Invalid ZOOM_CLIENT_ID format');
    return false;
  }
  
  if (ZOOM_CLIENT_SECRET.length < 20 || ZOOM_CLIENT_SECRET.length > 50) {
    console.error('❌ Invalid ZOOM_CLIENT_SECRET format');
    return false;
  }
  
  return true;
}

//-----------------------------------------------------
// Helper: Get access token from Zoom (OAuth)
//-----------------------------------------------------
async function getZoomAccessToken() {
  try {
    console.log("🔐 Requesting Zoom access token...");
    
    const auth = Buffer.from(`${ZOOM_CLIENT_ID}:${ZOOM_CLIENT_SECRET}`).toString('base64');
    const body = `grant_type=account_credentials&account_id=${ZOOM_ACCOUNT_ID}`;
    
    console.log("📤 Request details:");
    console.log("URL:", "https://zoom.us/oauth/token");
    console.log("Body:", body);
    console.log("Auth header length:", auth.length);
    
    const tokenResponse = await axios.post(
      "https://zoom.us/oauth/token",
      body,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 10000 // 10 second timeout
      }
    );
    
    console.log("✅ Access token obtained successfully");
    console.log("Token type:", tokenResponse.data.token_type);
    console.log("Expires in:", tokenResponse.data.expires_in, "seconds");
    
    return tokenResponse.data.access_token;
  } catch (error) {
    console.error("❌ OAuth Error Details:");
    console.error("Status:", error.response?.status);
    console.error("Status Text:", error.response?.statusText);
    console.error("Data:", JSON.stringify(error.response?.data, null, 2));
    console.error("Request URL:", error.config?.url);
    console.error("Request Method:", error.config?.method);
    console.error("Request Headers:", error.config?.headers);
    console.error("Request Data:", error.config?.data);
    
    // Specific error messages
    if (error.response?.status === 400) {
      const errorData = error.response.data;
      if (errorData?.error === 'invalid_request') {
        throw new Error('Invalid OAuth request. Check your app configuration and credentials.');
      } else if (errorData?.error === 'invalid_client') {
        throw new Error('Invalid client credentials. Verify Client ID and Client Secret.');
      } else if (errorData?.reason === 'The application is disabled') {
        throw new Error('Your Zoom app is not published/activated. Please activate it in Zoom Marketplace.');
      }
    }
    
    throw error;
  }
}

//-----------------------------------------------------
// Debug routes
//-----------------------------------------------------
app.get("/api/debug-env", (req, res) => {
  const result = {
    validation: validateEnvironment(),
    credentials: {
      accountId: ZOOM_ACCOUNT_ID ? {
        present: true,
        length: ZOOM_ACCOUNT_ID.length,
        preview: `${ZOOM_ACCOUNT_ID.slice(0, 4)}...${ZOOM_ACCOUNT_ID.slice(-4)}`
      } : { present: false },
      clientId: ZOOM_CLIENT_ID ? {
        present: true,
        length: ZOOM_CLIENT_ID.length,
        preview: `${ZOOM_CLIENT_ID.slice(0, 4)}...${ZOOM_CLIENT_ID.slice(-4)}`
      } : { present: false },
      clientSecret: ZOOM_CLIENT_SECRET ? {
        present: true,
        length: ZOOM_CLIENT_SECRET.length
      } : { present: false },
      sdkKey: ZOOM_SDK_KEY ? {
        present: true,
        length: ZOOM_SDK_KEY.length,
        preview: `${ZOOM_SDK_KEY.slice(0, 4)}...${ZOOM_SDK_KEY.slice(-4)}`
      } : { present: false },
      sdkSecret: ZOOM_SDK_SECRET ? {
        present: true,
        length: ZOOM_SDK_SECRET.length
      } : { present: false }
    }
  };
  
  res.json(result);
});

app.post("/api/test-oauth", async (req, res) => {
  try {
    if (!validateEnvironment()) {
      return res.status(400).json({
        success: false,
        error: "Environment validation failed"
      });
    }
    
    const accessToken = await getZoomAccessToken();
    
    // Test the token by getting account info
    const accountResponse = await axios.get(
      "https://api.zoom.us/v2/accounts/me",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        timeout: 10000
      }
    );
    
    res.json({
      success: true,
      tokenPreview: `${accessToken.slice(0, 10)}...`,
      account: {
        id: accountResponse.data.id,
        account_name: accountResponse.data.account_name,
        plan_type: accountResponse.data.plan_type
      }
    });
  } catch (error) {
    console.error("OAuth test failed:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data
    });
  }
});

//-----------------------------------------------------
// Route 1: Create Meeting
//-----------------------------------------------------
app.post("/api/create-meeting", async (req, res) => {
  try {
    console.log("🚀 Starting meeting creation...");
    
    if (!validateEnvironment()) {
      return res.status(500).json({
        error: "Server configuration error",
        message: "Environment validation failed"
      });
    }
    
    const accessToken = await getZoomAccessToken();
    console.log("✅ Access token received, creating meeting...");

    const meetingPayload = {
      topic: "Online Coaching Class",
      type: 1, // instant meeting
      settings: {
        host_video: true,
        participant_video: true,
        cn_meeting: false,
        in_meeting: false,
        join_before_host: true,
        mute_upon_entry: false,
        watermark: false,
        use_pmi: false,
        approval_type: 2,
        audio: "both",
        auto_recording: "none"
      }
    };

    console.log("📤 Creating meeting with payload:", JSON.stringify(meetingPayload, null, 2));

    const meetingResponse = await axios.post(
      "https://api.zoom.us/v2/users/me/meetings",
      meetingPayload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        timeout: 15000 // 15 second timeout
      }
    );

    console.log("✅ Meeting created successfully:", meetingResponse.data.id);

    // Return essential meeting data
    const meetingData = {
      id: meetingResponse.data.id.toString(),
      password: meetingResponse.data.password || "",
      joinUrl: meetingResponse.data.join_url,
      topic: meetingResponse.data.topic,
      startTime: meetingResponse.data.start_time,
      hostId: meetingResponse.data.host_id
    };

    res.json(meetingData);
  } catch (err) {
    console.error("❌ Meeting creation error:", err.message);
    console.error("Full error:", err.response?.data || err);
    
    const errorResponse = {
      error: "Failed to create meeting",
      message: err.message,
      statusCode: err.response?.status,
      details: err.response?.data
    };
    
    res.status(500).json(errorResponse);
  }
});

//-----------------------------------------------------
// Route 2: Generate SDK Signature (Fixed JWT generation)
//-----------------------------------------------------
app.post("/api/get-signature", (req, res) => {
  try {
    const { meetingNumber, role } = req.body;

    if (!meetingNumber || role === undefined) {
      return res.status(400).json({
        error: "Missing required fields: meetingNumber and role"
      });
    }

    if (!ZOOM_SDK_KEY || !ZOOM_SDK_SECRET) {
      return res.status(500).json({
        error: "SDK credentials not configured"
      });
    }

    const iat = Math.round((Date.now() - 30000) / 1000);
    const exp = iat + 60 * 60 * 2; // 2 hours

    const payload = {
      iss: ZOOM_SDK_KEY,
      alg: 'HS256',
      aud: 'zoom',
      appKey: ZOOM_SDK_KEY,
      tokenExp: exp,
      mn: parseInt(meetingNumber),
      role: parseInt(role),
      iat: iat,
      exp: exp
    };

    console.log("🔐 Generating signature for meeting:", meetingNumber, "role:", role);

    const token = jwt.sign(payload, ZOOM_SDK_SECRET, {
      algorithm: 'HS256',
      header: {
        alg: 'HS256',
        typ: 'JWT'
      }
    });

    console.log("✅ Signature generated successfully");

    res.json({
      signature: token,
      sdkKey: ZOOM_SDK_KEY
    });
  } catch (err) {
    console.error("❌ Signature error:", err.message);
    res.status(500).json({
      error: "Failed to generate signature",
      details: err.message
    });
  }
});

//-----------------------------------------------------
// Health check route
//-----------------------------------------------------
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: validateEnvironment()
  });
});

//-----------------------------------------------------
const PORT = process.env.PORT || 5000;

if (!validateEnvironment()) {
  console.error("❌ Server startup failed due to invalid environment configuration");
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
  console.log('🔍 Debug endpoints:');
  console.log(`   GET  http://localhost:${PORT}/api/debug-env`);
  console.log(`   POST http://localhost:${PORT}/api/test-oauth`);
  console.log(`   GET  http://localhost:${PORT}/api/health`);
});

