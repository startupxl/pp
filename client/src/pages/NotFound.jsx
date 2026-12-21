import { Link } from "react-router-dom";
import { btnPrimary } from "../components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md p-10">
      <h1 className="text-xl font-bold text-ink">There's no page at this address</h1>
      <p className="mt-1 text-ink-2">Check it for a typing mistake. Your documents are in My work, and every framework is in the Library.</p>
      <Link to="/" className={`${btnPrimary} mt-4`}>Go to Home</Link>
    </main>
  );
}
