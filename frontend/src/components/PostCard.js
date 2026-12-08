import { Link } from "react-router-dom";
import {
  ArrowBigUp,
  BadgeCheck,
  Clock,
  Flame,
  MessageCircle,
  Shield,
  Sparkles
} from "lucide-react";
import { timeAgo } from "../utils/timeAgo";

function PostCard({ post, activeSort, onToggleUpvote, upvoting }) {
  return (
    <article className="hc-card p-5 hover:border-plum-200 hover:shadow-md transition-all">
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold">
          {post.category || "General Wellness"}
        </span>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
          <Shield className="w-3.5 h-3.5 text-gray-400" />
          {post.authorDisplay || "Anonymous"}
        </span>

        <span className="text-gray-300 text-xs">·</span>

        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
          <Clock className="w-3 h-3" />
          {timeAgo(post.createdAt)}
        </span>

        {post.hasExpertReply && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-expert-50 text-expert-700 border border-expert-100 text-xs font-semibold">
            <BadgeCheck className="w-3.5 h-3.5" />
            Expert Replied
          </span>
        )}

        {post.needsExpertAttention && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
            <Sparkles className="w-3 h-3" />
            Expert Attention Requested
          </span>
        )}
      </div>

      {/* Title & Preview */}
      <Link to={`/post/${post._id}`} className="block group">
        <h2 className="text-lg font-bold text-gray-900 group-hover:text-plum-700 transition leading-snug mb-2">
          {post.title}
        </h2>
        <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
          {post.content}
        </p>
      </Link>

      {/* Bottom Action Bar */}
      <div className="mt-4 pt-3 border-t border-[#EFE7EB] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={upvoting}
            onClick={() => onToggleUpvote(post._id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              post.hasUpvoted
                ? "bg-plum-700 text-white border-plum-700 shadow-sm"
                : "bg-[#FAF8F9] text-gray-700 border-[#EFE7EB] hover:border-plum-200 hover:text-plum-700 hover:bg-plum-50"
            }`}
          >
            <ArrowBigUp className={`w-4 h-4 ${post.hasUpvoted ? "fill-current" : ""}`} />
            <span>{post.upvoteCount ?? 0}</span>
            <span className="hidden sm:inline">Helpful</span>
          </button>

          <Link
            to={`/post/${post._id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#FAF8F9] text-gray-600 border border-[#EFE7EB] hover:bg-gray-100 transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{post.commentCount ?? 0}</span>
            <span className="hidden sm:inline">
              {post.commentCount === 1 ? "Reply" : "Replies"}
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {activeSort === "trending" && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-plum-700">
              <Flame className="w-3.5 h-3.5" />
              Trending
            </span>
          )}

          <Link
            to={`/post/${post._id}`}
            className="text-xs font-semibold text-plum-700 hover:text-plum-800 hover:underline"
          >
            Read thread →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default PostCard;
