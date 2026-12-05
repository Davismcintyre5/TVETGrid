#!/usr/bin/env node
require('./dnsSet');

const path = require('path');
const readline = require('readline');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const Admin = require('../models/admin/Admin');
const User = require('../models/client/User');

const blue = '\x1b[36m';
const green = '\x1b[32m';
const yellow = '\x1b[33m';
const red = '\x1b[31m';
const reset = '\x1b[0m';
const bold = '\x1b[1m';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    return true;
  } catch (error) {
    console.log(`${red}Database connection failed: ${error.message}${reset}`);
    return false;
  }
}

function banner() {
  console.log(`
${green}${bold}   ╔══════════════════════════════════╗
   ║        TVETGRID ADMIN CLI        ║
   ╚══════════════════════════════════╝${reset}
`);
}

async function listAdmins() {
  const admins = await Admin.find({}).select('-password');
  if (admins.length === 0) {
    console.log(`\n${yellow}No admins found.${reset}\n`);
    return;
  }
  console.log(`\n${bold}Admins (${admins.length}):${reset}\n`);
  admins.forEach((a, i) => {
    const status = a.active ? `${green}active${reset}` : `${red}inactive${reset}`;
    const verified = a.emailVerified ? '' : ` ${yellow}(unverified)${reset}`;
    console.log(`  ${i + 1}. ${a.name || '(no name)'} | ${a.email} | ${a.role} | ${status}${verified}`);
  });
  console.log('');
}

async function createAdmin() {
  console.log(`\n${bold}Create New Admin${reset}\n`);
  const name = await question('  Name: ');
  const email = (await question('  Email: ')).toLowerCase().trim();
  const phone = await question('  Phone (optional): ');
  const password = await question('  Password (min 8): ');
  const roleChoice = await question('  Role (1=admin, 2=superadmin) [1]: ');

  if (!email || !password) {
    console.log(`\n${red}Email and password are required.${reset}\n`);
    return;
  }
  if (password.length < 8) {
    console.log(`\n${red}Password must be at least 8 characters.${reset}\n`);
    return;
  }

  if (await Admin.findOne({ email })) {
    console.log(`\n${red}An admin with that email already exists.${reset}\n`);
    return;
  }

  const admin = await Admin.create({
    name,
    email,
    phone,
    password,
    role: roleChoice === '2' ? 'superadmin' : 'admin',
    emailVerified: true,
    active: true,
  });

  console.log(`\n${green}Admin "${name || email}" created (${admin.role}).${reset}\n`);
}

async function manageAdmin() {
  const admins = await Admin.find({}).select('-password');
  if (admins.length === 0) {
    console.log(`\n${yellow}No admins found.${reset}\n`);
    return;
  }

  console.log(`\n${bold}Manage Admin${reset}\n`);
  admins.forEach((a, i) => {
    const status = a.active ? `${green}active${reset}` : `${red}inactive${reset}`;
    console.log(`  ${i + 1}. ${a.name || '(no name)'} (${a.email}) [${a.role}] [${status}]`);
  });

  const choice = await question(`\n  Select admin number (0 to cancel): `);
  const index = parseInt(choice, 10) - 1;
  if (choice === '0' || Number.isNaN(index) || index < 0 || index >= admins.length) {
    console.log(`\n${yellow}Cancelled.${reset}\n`);
    return;
  }

  const admin = await Admin.findById(admins[index]._id).select('+password');
  console.log(`\n  Selected: ${bold}${admin.name || admin.email}${reset}`);
  console.log('  1. Toggle active status');
  console.log('  2. Toggle role (admin / superadmin)');
  console.log('  3. Reset password');
  console.log('  4. Delete admin');
  console.log('  0. Cancel');

  const action = await question('\n  Action: ');

  switch (action) {
    case '1': {
      admin.active = !admin.active;
      if (!admin.active) admin.refreshTokenHash = null;
      await admin.save();
      console.log(`\n${green}Active: ${admin.active}${reset}\n`);
      break;
    }
    case '2': {
      admin.role = admin.role === 'superadmin' ? 'admin' : 'superadmin';
      await admin.save();
      console.log(`\n${green}Role: ${admin.role}${reset}\n`);
      break;
    }
    case '3': {
      const pw = await question('  New password: ');
      if (pw.length < 8) {
        console.log(`\n${red}Too short.${reset}\n`);
        break;
      }
      admin.password = pw;
      admin.refreshTokenHash = null;
      await admin.save();
      console.log(`\n${green}Password reset.${reset}\n`);
      break;
    }
    case '4': {
      const confirm = await question(`  ${red}Type DELETE to confirm: ${reset}`);
      if (confirm === 'DELETE') {
        await Admin.findByIdAndDelete(admin._id);
        console.log(`\n${green}Admin deleted.${reset}\n`);
      } else {
        console.log(`\n${yellow}Cancelled.${reset}\n`);
      }
      break;
    }
    default:
      console.log(`\n${yellow}Cancelled.${reset}\n`);
  }
}

async function listUsers() {
  const users = await User.find({}).select('-password');
  if (users.length === 0) {
    console.log(`\n${yellow}No users found.${reset}\n`);
    return;
  }
  console.log(`\n${bold}Users (${users.length}):${reset}\n`);
  users.slice(0, 50).forEach((u, i) => {
    const status = u.active ? `${green}active${reset}` : `${red}inactive${reset}`;
    const verified = u.emailVerified ? '' : ` ${yellow}(unverified)${reset}`;
    console.log(`  ${i + 1}. ${u.name || '(no name)'} | ${u.email} | plan:${u.plan} | ${status}${verified}`);
  });
  if (users.length > 50) console.log(`\n  ... and ${users.length - 50} more`);
  console.log('');
}

async function listCollections() {
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`\n${bold}Database Collections:${reset}\n`);
  let total = 0;
  for (const col of collections) {
    const count = await mongoose.connection.db.collection(col.name).countDocuments();
    total += count;
    console.log(`  ${col.name} | ${count} documents`);
  }
  console.log(`\n  Total: ${collections.length} collections, ${total} documents\n`);
}

async function dropCollection() {
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`\n${bold}Drop Collection${reset}\n`);
  collections.forEach((col, i) => console.log(`  ${i + 1}. ${col.name}`));

  const choice = await question(`\n  Select number (0 to cancel): `);
  const index = parseInt(choice, 10) - 1;
  if (choice === '0' || Number.isNaN(index) || index < 0 || index >= collections.length) {
    console.log(`\n${yellow}Cancelled.${reset}\n`);
    return;
  }

  const name = collections[index].name;
  const confirm = await question(`  ${red}Type "${name}" to DROP: ${reset}`);
  if (confirm === name) {
    await mongoose.connection.db.collection(name).drop();
    console.log(`\n${green}Dropped "${name}".${reset}\n`);
  } else {
    console.log(`\n${yellow}Cancelled.${reset}\n`);
  }
}

async function dropDatabase() {
  const dbName = mongoose.connection.db.databaseName;
  console.log(`\n${red}${bold}DROP ENTIRE DATABASE${reset}\n`);
  const c1 = await question(`  ${red}Type database name "${dbName}": ${reset}`);
  if (c1 !== dbName) return console.log(`\n${yellow}Cancelled.${reset}\n`);
  const c2 = await question(`  ${red}Type YES to confirm: ${reset}`);
  if (c2 !== 'YES') return console.log(`\n${yellow}Cancelled.${reset}\n`);
  await mongoose.connection.db.dropDatabase();
  console.log(`\n${green}Database "${dbName}" dropped.${reset}\n`);
}

async function mainMenu() {
  while (true) {
    console.log(`${bold}${blue}   ┌──────────────────────────────┐${reset}`);
    console.log(`${bold}${blue}   │        TVETGRID CLI          │${reset}`);
    console.log(`${bold}${blue}   ├──────────────────────────────┤${reset}`);
    console.log(`${blue}   │  1. List Admins              │${reset}`);
    console.log(`${blue}   │  2. Create Admin             │${reset}`);
    console.log(`${blue}   │  3. Manage Admin             │${reset}`);
    console.log(`${blue}   │  4. List Users               │${reset}`);
    console.log(`${blue}   │  5. List DB Collections      │${reset}`);
    console.log(`${blue}   │  6. Drop Collection          │${reset}`);
    console.log(`${blue}   │  7. Drop Database            │${reset}`);
    console.log(`${blue}   │  0. Exit                     │${reset}`);
    console.log(`${bold}${blue}   └──────────────────────────────┘${reset}`);

    const choice = await question('\n  Select option: ');
    switch (choice) {
      case '1': await listAdmins(); break;
      case '2': await createAdmin(); break;
      case '3': await manageAdmin(); break;
      case '4': await listUsers(); break;
      case '5': await listCollections(); break;
      case '6': await dropCollection(); break;
      case '7': await dropDatabase(); break;
      case '0':
        console.log(`\n${green}Goodbye!${reset}\n`);
        await mongoose.connection.close();
        process.exit(0);
      default:
        console.log(`\n${yellow}Invalid option.${reset}\n`);
    }
  }
}

(async () => {
  banner();
  const ok = await connectDB();
  if (!ok) process.exit(1);
  console.log(`${green}Connected: ${mongoose.connection.host}${reset}`);
  console.log(`${green}Database: ${mongoose.connection.db.databaseName}${reset}\n`);
  await mainMenu();
})();