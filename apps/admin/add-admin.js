const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://lqzvjqrbvgyjhwvqupfx.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxenZqcXJidmd5amh3dnF1cGZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzA5NTAwNSwiZXhwIjoyMDk4NjcxMDA1fQ.1eHuHGSMwG0pAgPXJuuE_1wbhYvVfHPSs0B_JvZTjMI'
);

async function run() {
  // Find the user by email
  const { data: users, error: userError } = await supabase.auth.admin.listUsers();
  
  if (userError) {
    console.error('Error listing users:', userError);
    return;
  }

  console.log('Users in Supabase:');
  users.users.forEach(u => console.log(`  - ${u.email} (${u.id})`));

  // Find the most recent non-admin user (assuming that's the one just logged in)
  const recentUser = users.users.find(u => u.email !== 'admin@test.com');
  
  if (!recentUser) {
    console.log('\nNo users found besides admin@test.com');
    return;
  }

  console.log(`\nAdding ${recentUser.email} to admins table as superadmin...`);

  const { error: insertError } = await supabase
    .from('admins')
    .insert([
      {
        user_id: recentUser.id,
        role: 'superadmin',
      },
    ]);

  if (insertError) {
    console.error('Error adding admin:', insertError);
  } else {
    console.log('✅ Admin added successfully!');
    console.log(`Email: ${recentUser.email}`);
    console.log('Role: superadmin');
    console.log('\nTry logging in again at http://localhost:3001');
  }
}

run();
