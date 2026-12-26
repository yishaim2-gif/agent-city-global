'use client';

import { Heart, MessageCircle, Music2, Share2, ThumbsDown } from 'lucide-react';

interface ShortsSafeZoneOverlayProps {
  channelHandle?: string;
  title?: string;
}

/**
 * Preview-only translucent overlay representing YouTube Shorts UI chrome.
 * Rendered as HTML above the <canvas>, so it is NEVER exported into the video file.
 */
export function ShortsSafeZoneOverlay({
  channelHandle = '@YourChannel',
  title = 'Your Viral Short Title Here',
}: ShortsSafeZoneOverlayProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between overflow-hidden rounded-[1.75rem]"
    >
      {/* Top safe margin dashed line */}
      <div className="border-b border-dashed border-rose-400/50 bg-rose-500/8 px-3 py-1.5 text-center text-[9px] font-semibold tracking-wider text-rose-200/80">
        SAFE ZONE · YouTube Shorts UI Preview
      </div>

      {/* Middle right action rail (Like, Dislike, Comment, Share) */}
      <div className="flex flex-1 items-end justify-between px-2.5 pb-3">
        {/* Bottom-left metadata area */}
        <div
          dir="ltr"
          className="max-w-[74%] space-y-1.5 rounded-lg border border-dashed border-amber-300/45 bg-black/35 p-2 text-left backdrop-blur-[2px]"
        >
          <div className="flex items-center gap-1.5">
            <span className="h-5 w-5 shrink-0 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500" />
            <span className="truncate text-[10px] font-bold text-white/90">
              {channelHandle}
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[8px] font-bold text-slate-950">
              Subscribe
            </span>
          </div>
          <p className="line-clamp-2 text-[9px] leading-tight text-white/85">
            {title}
          </p>
          <div className="flex items-center gap-1 text-[8px] text-white/75">
            <Music2 className="h-2.5 w-2.5" />
            <span className="truncate">Original Sound</span>
          </div>
        </div>

        {/* Right-edge action buttons */}
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-rose-300/40 bg-black/30 px-1.5 py-2.5 text-white/85">
          <div className="flex flex-col items-center gap-0.5">
            <Heart className="h-4 w-4" />
            <span className="text-[7px]">24K</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <ThumbsDown className="h-4 w-4" />
            <span className="text-[7px]">Dislike</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <MessageCircle className="h-4 w-4" />
            <span className="text-[7px]">842</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <Share2 className="h-4 w-4" />
            <span className="text-[7px]">Share</span>
          </div>
        </div>
      </div>

      {/* Bottom edge margin */}
      <div className="h-2 bg-rose-500/15" />
    </div>
  );
}
