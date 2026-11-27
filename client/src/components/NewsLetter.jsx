import React, { useState } from 'react';

const NewsLetter = () => {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    // TODO: Connect your newsletter API here
    setIsSubscribed(true);
    setEmail('');

    // Reset success message after 4 seconds
    setTimeout(() => {
      setIsSubscribed(false);
    }, 4000);
  };

  return (
    <section className="flex flex-col items-center justify-center text-center space-y-2 mt-24 pb-14 px-4">
      <h2 className="md:text-4xl text-2xl font-semibold text-gray-900">
        Never Miss a Deal!
      </h2>
      <p className="md:text-lg text-gray-500 max-w-lg pb-6">
        Subscribe to get the latest offers, new arrivals, and exclusive discounts.
      </p>

      {isSubscribed ? (
        <div className="bg-green-50 text-green-700 border border-green-200 px-6 py-3 rounded-md max-w-2xl w-full text-center font-medium transition-all">
          🎉 Thanks for subscribing! Check your inbox soon.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex items-center justify-between max-w-2xl w-full md:h-12 h-11"
        >
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-gray-300 rounded-l-md h-full outline-none w-full px-4 text-gray-700 placeholder-gray-400 focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            type="email"
            placeholder="Enter your email address"
            required
          />
          <button
            type="submit"
            className="md:px-12 px-8 h-full text-white bg-primary hover:bg-primary-dull transition-colors cursor-pointer rounded-r-md font-medium shrink-0"
          >
            Subscribe
          </button>
        </form>
      )}
    </section>
  );
};

export default NewsLetter;