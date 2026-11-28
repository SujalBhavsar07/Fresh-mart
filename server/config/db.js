import mongoose from 'mongoose';
import dns from 'dns';
import { initSingleAdmin } from './initAdmin.js';
import { initSingleSeller } from './initSeller.js';
import { seedDatabase } from '../scripts/seedDatabase.js';
import { migrateExistingOrdersUserName, cleanupDummyOrdersAndProducts } from '../controllers/orderController.js';
import { migrateUsers } from '../controllers/userController.js';

// Resolve MongoDB Atlas SRV records
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const connectDB = async () => {
  const primaryUri = process.env.MONGODB_URI;
  const atlasBackupUri = 'mongodb+srv://edusujal2007_db_user:SkzDMXrg5gurhub8@cluster0.vpfpdgg.mongodb.net/GroceryDeliveryDB?retryWrites=true&w=majority';
  const fallbackUri = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/GroceryDeliveryDB';

  let connected = false;

  try {
    if (primaryUri) {
      console.log('Connecting to Primary Database (GroceryDeliveryDB)...');
      await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 4000 });
      console.log('Database Connected Successfully (Primary Atlas)');
      connected = true;
    }
  } catch (error) {
    console.warn(`Primary DB connection failed (${error.message}). Attempting Atlas backup...`);
  }

  if (!connected && atlasBackupUri && atlasBackupUri !== primaryUri) {
    try {
      console.log('Connecting to Atlas Backup Database...');
      await mongoose.connect(atlasBackupUri, { serverSelectionTimeoutMS: 4000 });
      console.log('Database Connected Successfully (Atlas Backup)');
      connected = true;
    } catch (atlasErr) {
      console.warn(`Atlas backup connection failed (${atlasErr.message}). Attempting local fallback...`);
    }
  }

  if (!connected) {
    try {
      console.log('Connecting to Local MongoDB Fallback (GroceryDeliveryDB)...');
      await mongoose.connect(fallbackUri, { serverSelectionTimeoutMS: 4000 });
      console.log(`Database Connected Successfully (Local Fallback: ${fallbackUri})`);
      connected = true;
    } catch (fallbackError) {
      console.error('All Database Connection attempts failed:', fallbackError.message);
    }
  }

  if (connected) {
    try {
      await initSingleAdmin();
      await initSingleSeller();
      await seedDatabase();
      await migrateExistingOrdersUserName();
      await cleanupDummyOrdersAndProducts();
      await migrateUsers();
    } catch (initError) {
      console.warn('Post-DB connection initialization warning:', initError.message);
    }
  }
};

export default connectDB;
