import { notFound } from "next/navigation";

// Unknown paths under a locale render the localised 404 instead of the framework default.
export default function CatchAll() {
  notFound();
}
