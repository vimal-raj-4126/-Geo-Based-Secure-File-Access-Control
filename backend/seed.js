const User = require('./models/User');

const PROJECT_ORG = 'Geo-Based Secure File Access Control and Protection System';

const DEFAULT_USERS = [
  {
    name: 'System Admin',
    email: (process.env.ADMIN_EMAIL || 'test@gamil.com').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || '123',
    role: 'admin',
    organization: PROJECT_ORG,
    phone: '',
  },
  {
    name: 'Demo User',
    email: (process.env.DEMO_USER_EMAIL || 'user@test.com').toLowerCase(),
    password: process.env.DEMO_USER_PASSWORD || '123',
    role: 'user',
    organization: PROJECT_ORG,
    phone: '',
  },
];

/**
 * Seeds default admin + user accounts on first backend start.
 * Existing emails are left unchanged so restarts stay idempotent.
 */
async function seedDatabase() {
  for (const account of DEFAULT_USERS) {
    const existing = await User.findOne({ email: account.email });
    if (existing) {
      console.log(`Seed account ready: ${account.email} (${account.role})`);
      continue;
    }

    try {
      await User.create(account);
      console.log(`Seeded ${account.role} account: ${account.email}`);
    } catch (err) {
      if (err?.code === 11000) {
        console.log(`Seed account already exists: ${account.email}`);
        continue;
      }
      throw err;
    }
  }
}

module.exports = seedDatabase;
