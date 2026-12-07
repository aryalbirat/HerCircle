import { useState, useEffect } from "react";
import API from "../services/api";

import {
  FaEdit,
  FaCamera
} from "react-icons/fa";

import { toast } from "react-toastify";

function StudentProfile() {

  const [user, setUser] = useState(null);

  const [edit, setEdit] = useState(false);

  const [image, setImage] = useState(null);

  const [loading, setLoading] = useState(false);

  const [showPasswordModal, setShowPasswordModal] =
    useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: ""
  });

  const [form, setForm] = useState({
    name: "",
    email: ""
  });

  // LOAD USER
  useEffect(() => {

    const u = JSON.parse(
      localStorage.getItem("user")
    );

    if (u) {

      setUser(u);

      setForm({
        name: u.name,
        email: u.email
      });
    }

  }, []);

  // IMAGE
  const handleImage = (e) => {
    setImage(e.target.files[0]);
  };

  // UPDATE PROFILE
  const handleUpdate = async () => {

    try {

      // Email validation
      const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(form.email)) {
        return toast.error(
          "Please enter a valid email address"
        );
      }

      setLoading(true);

      const stored = JSON.parse(
        localStorage.getItem("user")
      );

      const userId = stored?._id;

      const formData = new FormData();

      formData.append("name", form.name);

      formData.append("email", form.email);

      if (image) {
        formData.append("profilePic", image);
      }

      const res = await API.put(
        `/users/${userId}`,
        formData
      );

      localStorage.setItem(
        "user",
        JSON.stringify(res.data)
      );

      setUser(res.data);

      setEdit(false);

      setImage(null);

      toast.success(
        "Profile updated successfully"
      );

    } catch (err) {

      console.error(err);

      toast.error(
        err.response?.data?.message ||
        "Update failed"
      );

    } finally {

      setLoading(false);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async () => {

    try {

      if (
        !passwordForm.currentPassword ||
        !passwordForm.newPassword
      ) {
        return toast.error(
          "Please fill all fields"
        );
      }

      if (
        passwordForm.newPassword.length < 6
      ) {
        return toast.error(
          "Password must be at least 6 characters"
        );
      }

      await API.put(
        "/users/change-password",
        passwordForm
      );

      toast.success(
        "Password updated successfully"
      );

      setShowPasswordModal(false);

      setPasswordForm({
        currentPassword: "",
        newPassword: ""
      });

    } catch (err) {

      console.error(err);

      toast.error(
        err.response?.data?.message ||
        "Error updating password"
      );
    }
  };

  if (!user) return null;

  const previewImage = image
    ? URL.createObjectURL(image)
    : user.profilePic
      ? `http://localhost:8070/uploads/${user.profilePic}`
      : `https://ui-avatars.com/api/?name=${user.name}`;

  return (
    <div className="p-6 flex justify-center bg-white">

      <div className="w-full max-w-5xl">

        {/* COVER */}
        <div className="h-28 bg-gradient-to-r from-orange-400 to-red-600 rounded-t-2xl"></div>

        {/* CARD */}
        <div className="bg-white shadow-xl rounded-b-2xl -mt-12 p-6">

          <div className="grid md:grid-cols-3 gap-6">

            {/* LEFT SIDE */}
            <div className="flex flex-col items-center text-center">

              <div className="relative">

                <img
                  src={previewImage}
                  alt="profile"
                  className="w-32 h-32 rounded-full object-cover border-4 border-white shadow"
                  onError={(e) => {
                    e.target.src =
                      "https://i.pravatar.cc/150";
                  }}
                />

                {edit && (

                  <label className="absolute bottom-0 right-0 bg-black text-white p-2 rounded-full cursor-pointer">

                    <FaCamera />

                    <input
                      type="file"
                      hidden
                      onChange={handleImage}
                    />

                  </label>

                )}

              </div>

              <h2 className="text-lg font-bold mt-3">
                {user.name}
              </h2>

              <p className="text-gray-500 text-sm">
                Student
              </p>

            </div>

            {/* RIGHT SIDE */}
            <div className="md:col-span-2 space-y-4">

              <div>

                <label className="text-sm text-gray-500">
                  Full Name
                </label>

                <input
                  disabled={!edit}
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value
                    })
                  }
                  className="w-full border p-2 rounded-lg mt-1"
                />

              </div>

              <div>

                <label className="text-sm text-gray-500">
                  Email
                </label>

                <input
                  disabled={!edit}
                  value={form.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      email: e.target.value
                    })
                  }
                  className="w-full border p-2 rounded-lg mt-1"
                />

              </div>

              {/* ACTIONS */}
              <div className="flex justify-between items-center pt-4">

                <button
                  onClick={() =>
                    setShowPasswordModal(true)
                  }
                  className="bg-orange-500 font-sm text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                  Change Password
                </button>

                {!edit ? (

                  <button
                    onClick={() => setEdit(true)}
                    className="bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >

                    <FaEdit /> Edit

                  </button>

                ) : (

                  <div className="flex gap-2">

                    <button
                      onClick={() => setEdit(false)}
                    >
                      Cancel
                    </button>

                    <button
                      onClick={handleUpdate}
                      className="bg-orange-600 text-white px-4 py-2 rounded-lg"
                    >
                      {loading
                        ? "Saving..."
                        : "Save"}
                    </button>

                  </div>

                )}

              </div>

            </div>

          </div>

        </div>

      </div>

      {/* PASSWORD MODAL */}
      {showPasswordModal && (

        <div className="fixed inset-0 bg-black/40 flex justify-center items-center">

          <div className="bg-white p-6 rounded-2xl w-[350px] space-y-4">

            <h3 className="text-lg font-semibold">
              Change Password
            </h3>

            <input
              type="password"
              placeholder="Current Password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  currentPassword:
                    e.target.value
                })
              }
              className="w-full border p-2 rounded"
            />

            <input
              type="password"
              placeholder="New Password"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  newPassword:
                    e.target.value
                })
              }
              className="w-full border p-2 rounded"
            />

            <div className="flex justify-end gap-2">

              <button
                onClick={() =>
                  setShowPasswordModal(false)
                }
              >
                Cancel
              </button>

              <button
                onClick={handleChangePassword}
                className="bg-orange-600 text-white px-4 py-1 rounded"
              >
                Save
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default StudentProfile;