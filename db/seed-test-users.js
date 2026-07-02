/**
 * Seed Test Users Script
 * Run with: node db/seed-test-users.js
 * This script creates test users with password "123456" for all roles
 * Requires DATABASE_URL to be set in .env file
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

// Read .env file manually
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  });
}

const testUsers = [
  // Admin User
  {
    id: 'admin_001',
    name: 'System Administrator',
    email: 'admin@hostel.edu',
    role: 'admin',
    department: 'Administration',
    hostel: null,
  },
  // Hostel Office Users
  {
    id: 'ho_001',
    name: 'Hostel Office Staff A',
    email: 'hostel.office.a@hostel.edu',
    role: 'hostel_office',
    department: 'Hostel Office',
    hostel: 'Hostel A',
  },
  {
    id: 'ho_002',
    name: 'Hostel Office Staff B',
    email: 'hostel.office.b@hostel.edu',
    role: 'hostel_office',
    department: 'Hostel Office',
    hostel: 'Hostel B',
  },
  // Supervisors
  {
    id: 'sup_001',
    name: 'Maintenance Supervisor',
    email: 'supervisor.maintenance@hostel.edu',
    role: 'supervisor',
    department: 'Maintenance',
    hostel: null,
  },
  {
    id: 'sup_002',
    name: 'Mess Supervisor',
    email: 'supervisor.mess@hostel.edu',
    role: 'supervisor',
    department: 'Mess',
    hostel: null,
  },
  {
    id: 'sup_003',
    name: 'Security Supervisor',
    email: 'supervisor.security@hostel.edu',
    role: 'supervisor',
    department: 'Security',
    hostel: null,
  },
  // Team Members
  {
    id: 'tm_001',
    name: 'Maintenance Team Member 1',
    email: 'tm.maintenance.1@hostel.edu',
    role: 'team_member',
    department: 'Maintenance',
    hostel: 'Hostel A',
  },
  {
    id: 'tm_002',
    name: 'Maintenance Team Member 2',
    email: 'tm.maintenance.2@hostel.edu',
    role: 'team_member',
    department: 'Maintenance',
    hostel: 'Hostel B',
  },
  {
    id: 'tm_003',
    name: 'Mess Team Member 1',
    email: 'tm.mess.1@hostel.edu',
    role: 'team_member',
    department: 'Mess',
    hostel: 'Hostel C',
  },
  {
    id: 'tm_004',
    name: 'Security Team Member 1',
    email: 'tm.security.1@hostel.edu',
    role: 'team_member',
    department: 'Security',
    hostel: 'Hostel D',
  },
  // Students
  {
    id: 'stu_001',
    name: 'Student Rahul Sharma',
    email: 'student.rahul@hostel.edu',
    role: 'student',
    department: 'General',
    hostel: 'Hostel A',
  },
  {
    id: 'stu_002',
    name: 'Student Priya Patel',
    email: 'student.priya@hostel.edu',
    role: 'student',
    department: 'General',
    hostel: 'Hostel B',
  },
  {
    id: 'stu_003',
    name: 'Student Amit Kumar',
    email: 'student.amit@hostel.edu',
    role: 'student',
    department: 'General',
    hostel: 'Hostel C',
  },
  {
    id: 'stu_004',
    name: 'Student Neha Singh',
    email: 'student.neha@hostel.edu',
    role: 'student',
    department: 'General',
    hostel: 'Hostel D',
  },
];

async function seedTestUsers() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('❌ DATABASE_URL is not set in .env file');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    console.log('Connecting to database...');
    await pool.query('SELECT NOW()');
    console.log('✅ Connected to database');
    
    console.log('Generating password hash for "123456"...');
    const passwordHash = await bcrypt.hash('123456', 10);
    console.log('Password hash generated');
    
    console.log('Inserting test users...');
    let inserted = 0;
    let skipped = 0;
    
    for (const user of testUsers) {
      try {
        await pool.query(
          `INSERT INTO users (id, name, email, password_hash, role, department, is_active, is_admin, hostel)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (email) DO UPDATE SET 
             name = EXCLUDED.name,
             password_hash = EXCLUDED.password_hash,
             role = EXCLUDED.role,
             department = EXCLUDED.department,
             hostel = EXCLUDED.hostel`,
          [
            user.id,
            user.name,
            user.email,
            passwordHash,
            user.role,
            user.department,
            true,
            user.role === 'admin',
            user.hostel,
          ]
        );
        inserted++;
        console.log(`  ✓ ${user.name} (${user.email})`);
      } catch (error) {
        if (error.message && error.message.includes('duplicate')) {
          skipped++;
          console.log(`  ⊘ ${user.name} (${user.email}) - already exists`);
        } else {
          throw error;
        }
      }
    }
    
    console.log(`\n✅ Successfully seeded ${inserted} test users`);
    if (skipped > 0) {
      console.log(`⚠️  Skipped ${skipped} users (already exist)`);
    }
    
    console.log('\n📋 Test Credentials:');
    console.log('   Password for all users: 123456\n');
    
    const roles = [...new Set(testUsers.map(u => u.role))];
    roles.forEach(role => {
      console.log(`   ${role.toUpperCase()}:`);
      testUsers
        .filter(u => u.role === role)
        .forEach(u => console.log(`     - ${u.email}`));
    });
    
    console.log('\n');
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding test users:', error.message);
    await pool.end();
    process.exit(1);
  }
}

seedTestUsers();
