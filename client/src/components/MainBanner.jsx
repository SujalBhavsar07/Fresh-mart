import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const MainBanner = () => {
  return (
    <section className="relative w-full overflow-hidden rounded-xl">
      {/* Background Images */}
      <img
        src={assets.main_banner_bg}
        alt="Main promotion banner"
        fetchPriority="high"
        className="w-full hidden md:block object-cover min-h-[360px]"
      />
      <img
        src={assets.main_banner_bg_sm}
        alt="Main promotion banner"
        fetchPriority="high"
        className="w-full md:hidden object-cover min-h-[420px]"
      />

      {/* Banner Overlay Content */}
      <div className="absolute inset-0 flex flex-col items-center md:items-start justify-end md:justify-center pb-16 md:pb-0 px-4 md:pl-16 lg:pl-24">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-center md:text-left max-w-xs md:max-w-sm lg:max-w-md leading-tight lg:leading-snug text-gray-900">
          Freshness You Can Trust, Savings You'll Love!
        </h1>

        <div className="flex items-center gap-3 sm:gap-4 mt-6 font-medium">
          {/* Main Action Link */}
          <Link
            to="/products"
            className="group flex items-center gap-2 px-7 md:px-9 py-3 bg-primary hover:bg-primary-dull transition-colors rounded text-white font-medium cursor-pointer"
          >
            Shop now
            <img
              className="w-4 h-4 transition-transform group-hover:translate-x-1 md:hidden"
              src={assets.white_arrow_icon}
              alt=""
            />
          </Link>

          {/* Secondary Action Link (Desktop) */}
          <Link
            to="/products"
            className="group hidden md:flex items-center gap-2 px-6 py-3 text-gray-800 hover:text-primary transition-colors cursor-pointer font-medium"
          >
            Explore deals
            <img
              className="w-4 h-4 transition-transform group-hover:translate-x-1"
              src={assets.black_arrow_icon}
              alt=""
            />
          </Link>
        </div>
      </div>
    </section>
  )
}

export default MainBanner