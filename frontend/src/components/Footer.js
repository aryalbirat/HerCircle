import { Heart, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="bg-white border-t border-[#EFE7EB] mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-plum-700 text-white flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 fill-current" />
            </span>
            <span className="font-display font-bold text-gray-900">HerCircle</span>
            <span className="text-xs text-gray-400">· Safe Health Community</span>
          </div>

          <div className="flex items-center gap-5 text-sm text-gray-500">
            <Link to="/" className="hover:text-plum-700 transition">
              Community
            </Link>
            <Link to="/resources" className="hover:text-plum-700 transition">
              Health Library
            </Link>
            <Link to="/register" className="hover:text-plum-700 transition">
              Join Anonymously
            </Link>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF8F9] border border-[#EFE7EB] flex items-start gap-2.5 text-xs text-gray-500 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-plum-700 shrink-0 mt-0.5" />
          <p>
            HerCircle is a private, peer-supported health awareness platform. Verified expert
            responses provide general educational guidance and are not a substitute for
            professional medical diagnosis or emergency care.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
