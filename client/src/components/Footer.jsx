import React from 'react'
import { Link } from 'react-router-dom'
import { assets, footerLinks } from '../assets/assets'

const Footer = () => {
  return (
    <footer className="px-6 md:px-16 lg:px-24 xl:px-32 mt-24 bg-primary/10">
      <div className="flex flex-col md:flex-row items-start justify-between gap-10 py-10 border-b border-gray-500/30 text-gray-600">
        <div>
          <img
            className="w-32"
            src={assets.logo1}
            alt="Fresh Mart Logo"
          />
          <p className="max-w-[410px] mt-6 text-sm leading-relaxed">
            We deliver fresh groceries and snacks straight to your door. Trusted by thousands, we aim to make your shopping experience simple and affordable.
          </p>
        </div>

        <div className="flex flex-wrap justify-between w-full md:w-[45%] gap-5">
          {footerLinks?.map((section) => (
            <div key={section.title}>
              <h3 className="font-semibold text-base text-gray-900 md:mb-5 mb-2">
                {section.title}
              </h3>
              <ul className="text-sm space-y-2">
                {section.links?.map((link) => (
                  <li key={link.text}>
                    {link.url?.startsWith('http') ? (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary transition-colors"
                      >
                        {link.text}
                      </a>
                    ) : (
                      <Link
                        to={link.url || '#'}
                        className="hover:text-primary transition-colors"
                      >
                        {link.text}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="py-4 border-t border-gray-500/10 flex flex-col sm:flex-row items-center justify-center gap-2 text-xs md:text-sm text-gray-500">
        <p>
          Copyright {new Date().getFullYear()} © Fresh Mart. All Rights Reserved.
        </p>
      </div>
    </footer>
  )
}

export default Footer