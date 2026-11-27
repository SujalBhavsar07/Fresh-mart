import mongoose from 'mongoose';
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import dns from 'dns';
import Admin from '../models/adminModel.js';
import connectDB from '../config/db.js';

// Configure DNS to resolve MongoDB Atlas SRV records
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

export const seedAdminAccount = async () => {
  const rawEmail = process.env.ADMIN_EMAIL || 'admin123@gmail.com';
  const adminEmail = rawEmail.replace(/['"]/g, '').toLowerCase().trim();
  const rawPassword = process.env.ADMIN_INITIAL_PASSWORD || 'admin123';
  const initialPassword = rawPassword.replace(/['"]/g, '').trim();

  console.log('--- Initializing Fresh Mart Single Admin Account ---');

  const existingAdmins = await Admin.find({});

  if (existingAdmins.length === 0) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(initialPassword, salt);

    const newAdmin = new Admin({
      adminId: 'ADM_001',
      name: 'Fresh Mart Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      mustChangePassword: false,
    });

    await newAdmin.save();
    console.log(`[Success] Created single authorized Admin account in MongoDB: ${adminEmail}`);
  } else {
    let primaryAdmin = existingAdmins.find(a => a.email.toLowerCase() === adminEmail);

    if (!primaryAdmin) {
      primaryAdmin = existingAdmins[0];
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(initialPassword, salt);
      await Admin.updateOne(
        { _id: primaryAdmin._id },
        {
          $set: {
            email: adminEmail,
            password: hashedPassword,
            name: 'Fresh Mart Admin',
            mustChangePassword: false,
          },
        }
      );
      primaryAdmin.email = adminEmail;
      console.log(`[Success] Configured Admin account email to: ${adminEmail}`);
    } else {
      const isMatch = await bcrypt.compare(initialPassword, primaryAdmin.password);
      if (!isMatch) {
        const salt = await bcrypt.genSalt(10);
        primaryAdmin.password = await bcrypt.hash(initialPassword, salt);
        primaryAdmin.mustChangePassword = false;
        await primaryAdmin.save();
        console.log(`[Success] Updated password for ${adminEmail}`);
      } else {
        console.log(`[Info] Admin account ${primaryAdmin.email} is already active.`);
      }
    }

    // Clean up any extra admin documents to strictly enforce only ONE admin
    if (existingAdmins.length > 1) {
      const extraIds = existingAdmins
        .filter(a => a._id.toString() !== primaryAdmin._id.toString())
        .map(a => a._id);
      if (extraIds.length > 0) {
        await Admin.deleteMany({ _id: { $in: extraIds } });
        console.log(`[Info] Cleaned up ${extraIds.length} redundant admin account(s). Only ONE admin exists.`);
      }
    }
  }

  const finalAdminCount = await Admin.countDocuments();
  console.log(`[Verified] Total Admin accounts in MongoDB: ${finalAdminCount}`);
};

// If run directly
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/seedAdmin.js')) {
  (async () => {
    try {
      const primaryUri = process.env.MONGODB_URI;
      const fallbackUri = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/GroceryDeliveryDB';
      let connected = false;

      if (primaryUri) {
        try {
          await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 4000 });
          connected = true;
          console.log('Connected to Primary MongoDB Atlas');
        } catch (e) {
          console.warn('Primary Atlas connection failed (' + e.message + '), trying local fallback...');
        }
      }

      if (!connected) {
        await mongoose.connect(fallbackUri, { serverSelectionTimeoutMS: 4000 });
        console.log('Connected to Local MongoDB Fallback');
      }

      await seedAdminAccount();
      process.exit(0);
    } catch (err) {
      console.error('Admin seeding failed:', err.message);
      process.exit(1);
    }
  })();
}

export default seedAdminAccount;
