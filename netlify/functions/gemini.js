exports.handler = async function(event, context) {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        // Parse the body sent from script.js
        const payload = JSON.parse(event.body);
        
        // Securely fetch API key from environment variables
        const API_KEY = process.env.GEMINI_API_KEY;
        
        if (!API_KEY) {
            return {
                statusCode: 500,
                body: JSON.stringify({ error: { message: "GEMINI_API_KEY is not configured on the server environment variables." } })
            };
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
        
        // Forward the request to Google Gemini API
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        // Pass along Google's HTTP status to frontend
        if (!response.ok) {
            return {
                statusCode: response.status,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            };
        }

        // Send successful result to frontend
        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        };

    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: { message: `Internal Function Error: ${error.message}` } })
        };
    }
};
