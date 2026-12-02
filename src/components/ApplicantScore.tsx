import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { scoreLevel } from "@/lib/applicantScore";
import { cn } from "@/lib/utils";

export function ScoreRing({ score, children, compact = false }: { score: number; children?: ReactNode; compact?: boolean }) {
  const progress = Math.max(0, Math.min(100, score));
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", compact ? "h-11 w-11" : "h-32 w-32")} role="img" aria-label={`Profile score: ${progress} out of 100`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="5" className="text-border" />
        <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="5" pathLength="100" strokeDasharray={`${progress} 100`} strokeLinecap="round" className="text-primary" />
      </svg>
      {children ?? <span className="flex flex-col items-center"><strong className="font-display text-3xl">{progress}</strong><span className="text-xs text-muted-foreground">out of 100</span></span>}
    </span>
  );
}

export function ScoreBadge({ score, level, showScore = true }: { score: number; level?: string; showScore?: boolean }) {
  return <Badge variant="secondary" className="w-fit whitespace-normal text-xs">{showScore ? `${score} · ` : ""}{level ?? scoreLevel(score)}</Badge>;
}