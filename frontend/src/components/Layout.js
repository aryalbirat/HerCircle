import Navbar from "./Navbar";
import Footer from "./Footer";

function Layout({ children, onOpenCreatePost }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F9] text-gray-900">
      <Navbar onOpenCreatePost={onOpenCreatePost} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default Layout;
