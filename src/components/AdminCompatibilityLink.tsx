import { Link } from "@tanstack/react-router";
export function AdminCompatibilityLink({ ownerId }: { ownerId: string }) {
  return <Link to="/admin/compatibility/$ownerId" params={{ ownerId }} className="block text-xs font-normal text-primary hover:underline">View compatibility profile</Link>;
}