import { useEffect, useState } from "react";
import avatar from "../../assets/avatar.jpg";
const UserModal2 = ({ isOpen, onClose, onSave, userData }) => {
  const [formData, setFormData] = useState( { name: "", email: "", role: "" });
  const userImg = userData?.profileImg ? userData?.profileImg : avatar;
 // console.log('userData', userData)
  useEffect(() => {
    if (userData) {
      setFormData({
        name: userData?.user?.username || "",
        email: userData?.user?.email || "",
        role: userData?.user?.colaboradores[0]?.funcao?.nome || "",
      });
    }
  }, [userData.user]);
  //console.log('formData', formData)

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSave = () => {
    onSave(formData);
    onClose(); // Close the modal after saving
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-96">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">User Details</h2>
        <div className="flex items-center justify-center mb-6">
            <div className="w-24 h-24 rounded-full bg-gray-600 overflow-hidden">
               <img
                    src={userImg}
                    alt="Profile"
                    className="w-full h-full object-cover"
                />
                </div>
            </div>
        <form>
          <div className="mb-4">
            <label className="block text-gray-600 mb-1">Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="w-full p-2 border rounded text-black"
              placeholder="Enter name"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-600 mb-1">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="w-full p-2 border rounded  text-black"
              placeholder="Enter email"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-600 mb-1">Role</label>
            <input
              type="text"
              name="role"
              value={formData.role}
              onChange={handleInputChange}
              className="w-full p-2 border rounded  text-black"
              placeholder="Enter role"
            />
          </div>
        </form>
        <div className="flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserModal2;
