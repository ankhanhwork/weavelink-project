"use client";

export default function ProductError({ reset }: { error: Error; reset: () => void }) {
  return <main className="catalog-page detail-page"><div className="catalog-heading"><p className="catalog-kicker">PRODUCT</p><h1>Product details are temporarily unavailable</h1><p role="alert">Please try again in a moment.</p><p><button type="button" onClick={reset}>Retry</button> <a className="detail-service-link" href="/catalog">Back to catalog</a></p></div></main>;
}
