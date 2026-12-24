"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PrivateBucket } from "@/lib/api/types";
import { Skeleton } from "@/components/ui";

/** Thumbnails of private files, opened through short-lived signed links. */
export function PrivateImages({ bucket, paths, large }: { bucket: PrivateBucket; paths: (string | null)[]; large?: boolean }) {
  const list = paths.filter((p): p is string => !!p);
  if (!list.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-3">
      {list.map((path) => <PrivateImage key={path} bucket={bucket} path={path} large={large} />)}
    </div>
  );
}

function PrivateImage({ bucket, path, large }: { bucket: PrivateBucket; path: string; large?: boolean }) {
  const url = useQuery({ queryKey: ["public", "signed", bucket, path], queryFn: () => api.privateUrl(bucket, path), staleTime: 5 * 60_000, gcTime: 5 * 60_000 }).data;
  const size = large ? "h-40 w-40" : "h-20 w-20";
  if (!url) return <Skeleton className={size} />;
  return (
    <a href={url} target="_blank" rel="noreferrer" className={`overflow-hidden rounded-xl border border-line ${size}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="h-full w-full object-cover" />
    </a>
  );
}
