export default async function handler(request, response) {
  // Get the URL from the server-side environment variables
  const appsScriptUrl = process.env.APPS_SCRIPT_URL;

  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Forward the data from your frontend to Google Apps Script
    const apiResponse = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(request.body),
    });

    const data = await apiResponse.json();

    console.log("got data  - ", data)
    console.log("url  - ", appsScriptUrl)
    return response.status(200).json(data);
  } catch (error) {
    return response.status(500).json({ error: 'Failed to fetch Apps Script' });
  }
}