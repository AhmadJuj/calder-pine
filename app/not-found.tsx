export default function NotFound() {
  return (
    <main className="marble" style={{ minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", padding: "2rem" }}>
      <div>
        <p className="eyebrow gold">404</p>
        <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.4rem)", marginBottom: "1.5rem" }}>This page has slipped a notch.</h1>
        <a href="/" className="btn btn-primary">Back to the shop</a>
      </div>
    </main>
  );
}
