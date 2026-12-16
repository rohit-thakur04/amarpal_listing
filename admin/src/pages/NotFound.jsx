import { Link } from "react-router";
import { EmptyState } from "../components/ui";

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      text="This page does not exist."
      action={
        <Link to="/" className="btn btn-primary">
          Go to Home
        </Link>
      }
    />
  );
}
