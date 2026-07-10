const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://lqzvjqrbvgyjhwvqupfx.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxenZqcXJidmd5amh3dnF1cGZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzA5NTAwNSwiZXhwIjoyMDk4NjcxMDA1fQ.1eHuHGSMwG0pAgPXJuuE_1wbhYvVfHPSs0B_JvZTjMI',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

async function run() {
  // Query the auth.users table to find the recently logged in user
  const { data: authUsers, error: queryError } = await supabase
    .from('auth.users')
    .select('id, email')
    .order('created_at', { ascending: false })
    .limit(5);

  if (queryError) {
    console.error('Error querying users:', queryError);
    return;
  }

  console.log('Recent users:');
  authUsers.forEach(u => console.log(`  - ${u.email} (${u.id})`));

  const recentUser = authUsers[0];
  
  if (!recentUser) {
    console.log('No users found');
    return;
  }

  console.log(`\nAdding ${recentUser.email} to admins table...`);

  const { error: insertError } = await supabase
    .from('admins')
    .insert([
      {
        user_id: recentUser.id,
        role: 'superadmin',
      },
    ]);

  if (insertError) {
    console.error('Error:', insertError.message);
  } else {
    console.log('✅ Done! Refresh the login page and try again.');
  }
}

run();
