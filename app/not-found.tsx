import Link from "next/link";

export default function NotFound() {
  return (
    <div className="prose">
      <h1>No page at this address</h1>
      <p>If you were looking for a site, there is no published record for it. That is not a clean bill of health.</p>
      <p><Link href="/">Search the records</Link></p>
    </div>
  );
}
