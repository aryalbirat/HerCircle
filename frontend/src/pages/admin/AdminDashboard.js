import Sidebar from "../../components/admin/Sidebar";
import AdminHeader from "../../components/admin/AdminHeader";
import StatsCard from "../../components/admin/StatsCard";

import {
  Users,
  UserCheck,
  FileText
} from "lucide-react";

import {
  useEffect,
  useState
} from "react";

import API from "../../services/api";

import { toast } from "react-toastify";

function AdminDashboard() {

  const [stats, setStats] = useState({
    students: 0,
    counselors: 0,
    resources: 0
  });

  const [collapsed, setCollapsed] =
    useState(false);

  const [mobileOpen, setMobileOpen] =
    useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {

    try {

      const res = await API.get(
        "/admin/stats"
      );

      setStats(res.data);

    } catch (err) {

      console.log(err);

      toast.error(
        err.response?.data?.message ||
        "Failed to load dashboard statistics"
      );
    }
  };

  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div
        className={`transition-all duration-300 p-6 md:p-5 space-y-8
        ${
          collapsed
            ? "md:ml-20"
            : "md:ml-64"
        }`}
      >

        <AdminHeader
          setMobileOpen={
            setMobileOpen
          }
          collapsed={collapsed}
          setCollapsed={
            setCollapsed
          }
        />

        {/* HEADER */}
        <div className="flex justify-between items-center">

          {/* 
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
              Dashboard
            </h1>

            <p className="text-sm text-gray-500">
              Monitor your system performance & activity
            </p>
          </div>
          */}

        </div>

        {/* STATS */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

          <StatsCard
            title="Students"
            value={stats.students}
            growth={12}
            icon={
              <Users size={20} />
            }
            color="bg-blue-100 text-blue-600"
          />

          <StatsCard
            title="Counselors"
            value={stats.counselors}
            growth={8}
            icon={
              <UserCheck size={20} />
            }
            color="bg-purple-100 text-purple-600"
          />

          <StatsCard
            title="Resources"
            value={stats.resources}
            growth={15}
            icon={
              <FileText size={20} />
            }
            color="bg-orange-100 text-orange-600"
          />

        </div>

      </div>

    </div>
  );
}

export default AdminDashboard;