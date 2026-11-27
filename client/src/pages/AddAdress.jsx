import React, { useState } from "react";
import { assets } from "../assets/assets";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

// Optimized InputField component
const InputField = ({
  type = "text",
  placeholder,
  name,
  value,
  handleChange,
  required = true,
}) => (
  <input
    className="w-full px-3 py-2.5 border border-gray-300 rounded outline-none text-gray-700 focus:border-primary transition text-sm"
    type={type}
    placeholder={placeholder}
    onChange={handleChange}
    name={name}
    value={value}
    required={required}
  />
);

const AddAdress = () => {
  const { navigate } = useAppContext();

  const [address, setAddress] = useState({
    firstName: "",
    lastName: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: "",
    phone: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAddress((prevAddress) => ({
      ...prevAddress,
      [name]: value,
    }));
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    try {
      // Save address logic (API call or localStorage integration)
      const formattedAddress = {
        ...address,
        fullName: `${address.firstName || ""} ${address.lastName || ""}`.trim(),
      };
      localStorage.setItem("userAddress", JSON.stringify(formattedAddress));
      toast.success("Shipping address saved successfully!");

      // Navigate back to checkout/cart page
      navigate("/cart");
    } catch {
      toast.error("Failed to save address. Please try again.");
    }
  };

  return (
    <div className="mt-12 pb-16">
      <h1 className="text-2xl md:text-3xl text-gray-700">
        Add Shipping{" "}
        <span className="font-semibold text-primary">Address</span>
      </h1>

      <div className="flex flex-col-reverse md:flex-row items-center justify-between mt-8 gap-8">
        <div className="flex-1 w-full max-w-md">
          <form
            onSubmit={onSubmitHandler}
            className="space-y-3.5 text-sm"
          >
            <div className="grid grid-cols-2 gap-4">
              <InputField
                handleChange={handleChange}
                value={address.firstName}
                name="firstName"
                placeholder="First Name"
              />
              <InputField
                handleChange={handleChange}
                value={address.lastName}
                name="lastName"
                placeholder="Last Name"
              />
            </div>

            <InputField
              handleChange={handleChange}
              value={address.email}
              name="email"
              type="email"
              placeholder="Email Address"
            />

            <InputField
              handleChange={handleChange}
              value={address.street}
              name="street"
              placeholder="Street Address"
            />

            <div className="grid grid-cols-2 gap-4">
              <InputField
                handleChange={handleChange}
                value={address.city}
                name="city"
                placeholder="City"
              />
              <InputField
                handleChange={handleChange}
                value={address.state}
                name="state"
                placeholder="State"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InputField
                handleChange={handleChange}
                value={address.zipcode}
                name="zipcode"
                type="text"
                placeholder="Zip Code"
              />
              <InputField
                handleChange={handleChange}
                value={address.country}
                name="country"
                placeholder="Country"
              />
            </div>

            <InputField
              handleChange={handleChange}
              value={address.phone}
              name="phone"
              type="tel"
              placeholder="Phone Number"
            />

            <button
              type="submit"
              className="w-full mt-6 bg-primary text-white py-3 rounded font-medium hover:bg-primary-dull transition cursor-pointer uppercase text-sm tracking-wider"
            >
              Save Address
            </button>
          </form>
        </div>

        {assets?.add_address_image && (
          <div className="flex-1 flex justify-center md:justify-end max-w-md">
            <img
              className="w-full max-w-sm h-auto object-contain"
              src={assets.add_address_image}
              alt="Add address visual"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default AddAdress;