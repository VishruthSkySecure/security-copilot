import { cn } from "@/lib/utils";

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
  inverse?: boolean;
  size?: "default" | "large";
}

export function BrandMark({
  compact = false,
  className,
  inverse = false,
  size = "default",
}: BrandMarkProps) {
  const large = size === "large";

  return (
    <div
      className={cn("flex min-w-0 items-center", large ? "gap-4" : "gap-3", className)}
      aria-label="Bajaj Finserv"
    >
      <div
        className={cn(
          "grid shrink-0 place-items-center rounded-full font-black",
          large ? "size-16 border-[5px] text-[32px]" : "size-10 border-4 text-xl",
          inverse ? "border-white bg-white text-[#0866e9]" : "border-[#0866e9] bg-white text-[#0866e9]",
        )}
      >
        B
      </div>
      {!compact && (
        <div
          className={cn(
            "min-w-0 font-black tracking-normal",
            large ? "text-[28px] leading-[0.82]" : "text-[15px] leading-[0.86]",
            inverse ? "text-white" : "text-[#102044]",
          )}
        >
          <span className="block">BAJAJ</span>
          <span className="block">FINSERV</span>
        </div>
      )}
    </div>
  );
}
