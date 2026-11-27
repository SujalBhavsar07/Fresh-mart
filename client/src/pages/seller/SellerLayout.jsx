import React from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { assets } from '../../assets/assets'
import { useAppContext } from '../../context/AppContext'
import toast from 'react-hot-toast'

const SellerLayout = () => {
  const { logoutSellerAction, sellerInfo } = useAppContext()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = location.pathname.startsWith('/seller') ? '/seller' : '/admin'

  const sidebarLinks = [
    { name: "Dashboard", path: `${basePath}`, icon: assets.product_list_icon },
    { name: "Categories", path: `${basePath}/categories`, icon: assets.product_list_icon },
    { name: "Products & Stock", path: `${basePath}/products`, icon: assets.product_list_icon },
    { name: "Add Product", path: `${basePath}/add-product`, icon: assets.add_icon },
    { name: "Orders", path: `${basePath}/orders`, icon: assets.order_icon },
    { name: "Users", path: `${basePath}/users`, icon: assets.profile_icon },
  ]

  const handleLogout = async () => {
    await logoutSellerAction()
    toast.success("Logged out from Admin Panel")
    navigate("/admin/login", { replace: true })
  }

  const handleExitToHome = async () => {
    await logoutSellerAction()
    navigate("/", { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navbar */}
      <div className="flex items-center justify-between px-4 md:px-8 border-b border-gray-200 py-3 bg-white sticky top-0 z-20">
        <button 
          onClick={handleExitToHome} 
          className="flex items-center gap-2 cursor-pointer bg-transparent border-none text-left" 
          title="Exit Admin Panel to Store Home"
        >
          <img className="h-9 w-auto" src={assets.logo1} alt="Fresh Mart Logo" />
          <span className="text-xs font-semibold bg-primary/10 text-primary px-2.5 py-0.5 rounded-md hidden sm:inline-block">
            Fresh Mart Admin
          </span>
        </button>
        <div className="flex items-center gap-4 text-gray-600">
          <p className="text-sm md:text-base font-medium text-gray-800">
            Hi, {sellerInfo?.name || "Admin"}
          </p>
          <button 
            onClick={handleLogout}
            className="border border-gray-300 rounded-full text-xs md:text-sm px-4 py-1.5 hover:bg-gray-100 transition cursor-pointer text-gray-700 font-medium"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Sidebar + Main Content Layout */}
      <div className="flex flex-1">
        {/* Sidebar Navigation */}
        <aside className="md:w-64 w-16 border-r border-gray-200 min-h-[calc(100vh-61px)] text-base pt-4 flex flex-col bg-white flex-shrink-0">
          {sidebarLinks.map((item, index) => (
            <NavLink
              to={item.path}
              key={index}
              end={item.path === basePath}
              title={item.name}
              className={({ isActive }) =>
                `flex items-center py-3 px-4 gap-3 transition-colors ${
                  isActive
                    ? "border-r-4 md:border-r-[6px] bg-primary/10 border-primary text-primary font-medium"
                    : "hover:bg-gray-50 border-transparent text-gray-700"
                }`
              }
            >
              <img src={item.icon} alt={item.name} className="w-5 h-5 object-contain" />
              <p className="md:block hidden text-sm">{item.name}</p>
            </NavLink>
          ))}
        </aside>

        {/* Nested Route Render Area */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default SellerLayout
