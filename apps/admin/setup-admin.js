const https = require('https');

// Use Supabase REST API to query users and add admin
const url = 'https://lqzvjqrbvgyjhwvqupfx.supabase.co/rest/v1/rpc/get_user_id_by_email';

const options = {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxenZqcXJidmd5amh3dnF1cGZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzA5NTAwNSwiImV4cCI6MjA5ODY3MTAwNX0.1eHuHGSMwG0pAgPXJuuE_1wbhYvVfHPSs0B_JvZTjMI',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxenZqcXJidmd5amh3dnF1cGZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzA5NTAwNSwiZXhwIjoyMDk4NjcxMDA1fQ.1eHuHGSMwG0pAgPXJuuE_1wbhYvVfHPSs0B_JvZTjMI',
  },
};

const req = https.request(url, options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Response:', data);
  });
});

req.on('error', (e) => {
  console.error('Error:', e.message);
});

req.write(JSON.stringify({ p_email: 'admin@test.com' }));
req.end();
