import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function IdVerifiedBadge() {
  return <Badge variant="outline" className="w-fit gap-1 text-xs text-primary"><BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />ID verified</Badge>;
}