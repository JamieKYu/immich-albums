"use client";
import { useState } from "react";
import Link from "next/link";
import { createApiUrl, createStaticUrl } from "@/lib/basePath";

const PLACEHOLDER_THUMBNAIL = createStaticUrl('/album-placeholder.svg');

interface Album {
  id: string;
  albumName: string;
  albumThumbnailAssetId: string;
  [key: string]: unknown;
}

export default function AlbumGrid({ albums }: { albums: Album[] }) {
  // Albums whose cover thumbnail failed to load. Unlike PhotoGrid — which drops
  // broken photos from the grid — an album still needs to be reachable, so it
  // falls back to a placeholder cover instead of disappearing.
  const [failedThumbnails, setFailedThumbnails] = useState<Set<string>>(new Set());

  const handleThumbnailError = (albumId: string) => {
    // Return the same Set when already recorded so React bails out of the
    // re-render, in case the placeholder itself ever fails to load too.
    setFailedThumbnails(prev => prev.has(albumId) ? prev : new Set([...prev, albumId]));
  };

  const handleAlbumClick = () => {
    // Save scroll position when navigating to album
    sessionStorage.setItem('albumsScrollPosition', window.scrollY.toString());
  };
  // Generate deterministic rotation based on album ID
  const getRotation = (albumId: string) => {
    let hash = 0;
    for (let i = 0; i < albumId.length; i++) {
      const char = albumId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return (Math.abs(hash) % 600) / 100 - 3; // Range: -3 to 3 degrees
  };

  const getTextRotation = (albumId: string) => {
    let hash = 0;
    for (let i = 0; i < albumId.length; i++) {
      const char = albumId.charCodeAt(i);
      hash = ((hash << 3) - hash) + char;
      hash = hash & hash;
    }
    return (Math.abs(hash) % 400) / 100 - 2; // Range: -2 to 2 degrees
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 items-center">
      {albums.map((album) => {
        // An empty album has no thumbnail asset at all — skip the request that
        // would only 400 and go straight to the placeholder.
        const usePlaceholder = !album.albumThumbnailAssetId || failedThumbnails.has(album.id);
        const thumbnailSrc = usePlaceholder
          ? PLACEHOLDER_THUMBNAIL
          : createApiUrl(`/thumbnail/${album.albumThumbnailAssetId}`);

        return (
        <Link key={album.id} href={`/albums/${album.id}`} onClick={handleAlbumClick}>
          <div
            className="cursor-pointer transform hover:scale-105 transition-all duration-300 hover:rotate-1"
            style={{
              transform: `rotate(${getRotation(album.id)}deg)`,
              filter: 'drop-shadow(4px 4px 8px rgba(0,0,0,0.3))'
            }}
          >
            {/* Polaroid Frame: stays light paper in dark mode too, like the
                theme's .photo-print (paper #fffdf9; light-mode card-border,
                mosaic-bg and foreground for the border, mat and caption). */}
            <div className="bg-[#fffdf9] p-3 pb-16 rounded-sm shadow-xl border border-[#e3dbd3]">
              {/* Photo */}
              <div className="bg-[#ece5dc] p-1 rounded-sm">
                <img
                  src={thumbnailSrc}
                  alt={album.albumName}
                  className="w-full object-cover rounded-sm"
                  // The placeholder gets a fixed ratio so the polaroid frame keeps
                  // its shape instead of collapsing to the SVG's natural size.
                  style={{ aspectRatio: usePlaceholder ? '4 / 3' : 'auto' }}
                  onError={() => handleThumbnailError(album.id)}
                />
              </div>

              {/* Handwritten Caption */}
              <div className="pt-4 px-2">
                <p
                  className="text-center text-[#27201b] leading-relaxed transform font-kalam italic"
                  style={{
                    fontSize: '20px',
                    fontWeight: '400',
                    transform: `rotate(${getTextRotation(album.id)}deg)`,
                    textShadow: '0.5px 0.5px 1px rgba(0,0,0,0.1)'
                  }}
                >
                  {album.albumName}
                </p>
              </div>
            </div>
          </div>
        </Link>
        );
      })}
    </div>
  );
}
