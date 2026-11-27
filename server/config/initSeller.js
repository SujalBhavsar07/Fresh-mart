
import Seller from '../models/sellerModel.js';

// Database-only Seller check: Verifies registered Seller accounts in MongoDB 'sellers' collection
export const initSingleSeller = async () => {
  try {
    const sellerCount = await Seller.countDocuments();
    if (sellerCount === 0) {
      console.log('Seller account check: 0 sellers registered in MongoDB. Ready for seller registration (Limit: 2).');
    } else {
      console.log(`Seller account check: ${sellerCount} Seller account(s) verified in MongoDB 'sellers' collection.`);
    }
  } catch (error) {
    console.warn('Seller initial setup check warning:', error.message);
  }
};

export default initSingleSeller;
