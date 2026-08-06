import Navbar from "@/components/layout/Navbar";

export default function SettingsPage() {
  return (
    <main className="min-h-screen flex flex-col relative z-0">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center pt-24 pb-12 px-6">
        <h1 className="text-4xl font-black text-white mb-4">Settings</h1>
        <p className="text-silver/70">App settings will appear here.</p>
      </div>
    </main>
  );
}
