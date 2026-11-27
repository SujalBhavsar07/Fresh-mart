import React from 'react'
import { assets, features } from '../assets/assets'

const BottomBanner = () => {
  return (
    <div className="relative mt-24 overflow-hidden rounded-xl">
      {/* Responsive Banner Images */}
      <img
        src={assets.bottom_banner_image}
        alt="Why Choose Us Banner"
        loading="lazy"
        className="w-full hidden md:block object-cover min-h-[350px]"
      />
      <img
        src={assets.bottom_banner_image_sm}
        alt="Why Choose Us Banner"
        loading="lazy"
        className="w-full md:hidden object-cover min-h-[450px]"
      />

      {/* Overlay Content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 md:items-end md:pr-16 lg:pr-24">
        <div className="max-w-md w-full">
          <h2 className="text-2xl sm:text-3xl font-semibold text-primary mb-6 text-center md:text-left">
            Why We Are the Best?
          </h2>

          <div className="flex flex-col gap-4">
            {features?.map((feature) => (
              <div
                key={feature.id || feature.title}
                className="flex items-start md:items-center gap-4"
              >
                <img
                  src={feature.icon}
                  alt={feature.title}
                  className="w-9 h-9 md:w-11 md:h-11 object-contain shrink-0"
                />
                <div>
                  <h3 className="text-base md:text-lg font-semibold text-gray-800">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-xs md:text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default BottomBanner