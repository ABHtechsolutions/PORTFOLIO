export const metadata = { title: "Setup" };
export default function Setup() {
  return (
    <main className="grid min-h-screen place-items-center bg-page p-6">
      <div className="card max-w-xl p-8 sm:p-12">
        <h1 className="heading text-4xl">Connect <em>Supabase</em></h1>
        <p className="mt-4 text-muted">
          Environment variables are missing. For local use run <code>npm run db</code> and <code>npm run api</code>,
          then restart <code>npm run dev</code>. See the README.
        </p>
      </div>
    </main>
  );
}
