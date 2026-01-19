import Dashboard from "@/components/dashboard/Dashboard";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-100">
      <main className="mx-auto max-w-7xl gap-6 px-6 py-10 lg:px-10">
        <Dashboard />
      </main>
    </div>
  );
}
