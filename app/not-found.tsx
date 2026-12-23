import Link from "next/link";
export default function Missing() {
  return (
    <div className="empty space">
      <img width="42" alt="" src="/images/brand/symbol.webp" />
      <h1>This page has moved.</h1>
      <p>The collection is a good place to find your way back.</p>
      <Link href="/shop" className="btn solid">
        Explore the collection
      </Link>
    </div>
  );
}
