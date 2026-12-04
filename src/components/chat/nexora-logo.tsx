import Image from "next/image";
import { cn } from "@/lib/utils";

/** Shared NEXORA logo image used throughout the app. */
export function NexoraLogo({
  className,
  glow = false,
}: {
  className?: string;
  glow?: boolean;
}) {
  return (
    <Image
      src="/logo.jpg"
      alt="NEXORA"
      width={32}
      height={32}
      className={cn("size-8 object-contain", glow && "nexora-glow", className)}
    />
  );
}
