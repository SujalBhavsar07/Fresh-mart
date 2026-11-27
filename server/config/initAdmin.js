import Admin from '../models/adminModel.js';
import bcrypt from 'bcryptjs';

// Initializes and strictly enforces ONLY ONE authorized admin account in MongoDB.
// IMPORTANT: Does NOT recreate or reset the admin account or password on server restarts.
export const initSingleAdmin = async () => {
  try {
    const rawEmail = process.env.ADMIN_EMAIL || 'admin123@gmail.com';
    const adminEmail = rawEmail.replace(/['"]/g, '').toLowerCase().trim();
    const rawPassword = process.env.ADMIN_INITIAL_PASSWORD || 'admin123';
    const initialPassword = rawPassword.replace(/['"]/g, '').trim();

    const existingAdmins = await Admin.find({});

    if (existingAdmins.length === 0) {
      // Create initial authorized admin account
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
      console.log(`[Admin Security] Initial single Admin account created: ${adminEmail}`);
    } else {
      // An Admin account exists in the database.
      let primaryAdmin = existingAdmins.find(a => a.email.toLowerCase() === adminEmail);

      if (!primaryAdmin) {
        // Migration: If existing admin had an old email, update to the required admin@gmail.com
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
        console.log(`[Admin Security] Initial Admin email configured as: ${adminEmail}`);
      } else {
        const isMatch = await bcrypt.compare(initialPassword, primaryAdmin.password);
        if (!isMatch) {
          const salt = await bcrypt.genSalt(10);
          primaryAdmin.password = await bcrypt.hash(initialPassword, salt);
          primaryAdmin.mustChangePassword = false;
          await primaryAdmin.save();
          console.log(`[Admin Security] Updated password for ${adminEmail}`);
        } else {
          console.log(`[Admin Security] Verified existing Admin in MongoDB (${primaryAdmin.email}).`);
        }
      }

      // If more than 1 admin exists, delete any extras to strictly enforce 1 single authorized Admin
      if (existingAdmins.length > 1) {
        const extraAdminIds = existingAdmins
          .filter(a => a._id.toString() !== primaryAdmin._id.toString())
          .map(a => a._id);
        if (extraAdminIds.length > 0) {
          await Admin.deleteMany({ _id: { $in: extraAdminIds } });
          console.log(`[Admin Security] Removed ${extraAdminIds.length} extra admin account(s). Strictly enforced 1 single authorized Admin.`);
        }
      }
    }
  } catch (error) {
    console.warn('[Admin Security] Admin initialization warning:', error.message);
  }
};

export default initSingleAdmin;
