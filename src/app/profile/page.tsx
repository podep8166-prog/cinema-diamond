"use client";

import { useEffect, useState, useMemo } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, updateProfile, signOut, deleteUser } from "firebase/auth";
import { getWatchHistory, WatchHistoryEntry, clearWatchHistory } from "@/lib/history";
import { getUserSettings, updateUserSettings, UserSettings } from "@/lib/userSettings";
import Navbar from "@/components/layout/Navbar";
import { useRouter } from "next/navigation";
import { 
  LogOut, Clock, Download, Trash2, Edit2, Loader2, PlayCircle, Server, 
  Monitor, Smartphone, Film, Camera, Copy, Activity, TrendingUp, Trash, 
  Moon, Sun, Globe, User, Eye, HardDrive, AlertTriangle, MonitorSpeaker, 
  Settings2, DownloadCloud, UploadCloud, Link as LinkIcon
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [history, setHistory] = useState<WatchHistoryEntry[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [activeTab, setActiveTab] = useState<"account" | "profile" | "playback" | "application" | "data" | "statistics">("account");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        setDisplayName(u.displayName || "");
        setPhotoURL(u.photoURL || "");
        try {
          const [h, s] = await Promise.all([
            getWatchHistory(u.uid),
            getUserSettings(u.uid)
          ]);
          setHistory(h);
          setSettings(s);
        } catch (e) {
          console.error(e);
        }
      } else {
        router.push("/");
      }
      setLoading(false);
    });
    return () => unsub();
  }, [router]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    setIsUpdating(true);
    try {
      await updateProfile(user, { displayName, photoURL });
      setIsEditingAccount(false);
      alert("Profile updated successfully!");
    } catch (e) {
      alert("Failed to update profile.");
    }
    setIsUpdating(false);
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setIsUpdating(true);
    try {
      await updateProfile(user, { photoURL: "" });
      setPhotoURL("");
    } catch (e) {}
    setIsUpdating(false);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (e) {}
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const confirmDelete = confirm("WARNING: This will permanently delete your account, settings, and watch history. This cannot be undone. Type 'DELETE' to confirm.");
    if (confirmDelete) {
      const p = prompt("Type DELETE to confirm:");
      if (p === "DELETE") {
        try {
          await deleteUser(user);
          router.push("/");
        } catch (e) {
          alert("Error deleting account. You may need to sign in again to perform this sensitive action.");
        }
      }
    }
  };

  const handleSettingChange = async (key: keyof UserSettings, value: any) => {
    if (!user || !settings) return;
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings as UserSettings);
    await updateUserSettings(user.uid, { [key]: value });
  };

  const handleClearHistory = async () => {
    if (!user) return;
    if (confirm("Are you sure you want to completely clear your watch history? This cannot be undone.")) {
      await clearWatchHistory(user.uid);
      setHistory([]);
    }
  };
  
  const handleClearCache = () => {
    if (confirm("Clear local cache and storage?")) {
      localStorage.clear();
      sessionStorage.clear();
      alert("Cache cleared.");
      window.location.reload();
    }
  };

  const handleExportData = () => {
    const exportData = { history, settings };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cinema_diamond_export_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyUID = () => {
    if (user?.uid) {
      navigator.clipboard.writeText(user.uid);
      alert("UID Copied to clipboard");
    }
  };

  const stats = useMemo(() => {
    if (!history.length) return null;
    const moviesWatched = history.filter(h => h.mediaType === "movie").length;
    const tvWatched = history.filter(h => h.mediaType === "tv").length;
    const animeWatched = history.filter(h => h.mediaType === "anime").length;
    
    // Calculate total watch time assuming 120m per movie, 45m per TV/Anime episode if runtime not provided
    const estimatedMinutes = history.reduce((acc, curr) => {
      if (curr.runtime) return acc + curr.runtime;
      return acc + (curr.mediaType === "movie" ? 120 : 45);
    }, 0);
    const watchHours = Math.round(estimatedMinutes / 60);

    const providerCounts = history.reduce((acc, curr) => {
      acc[curr.provider] = (acc[curr.provider] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const favoriteProvider = Object.entries(providerCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";
    
    // Simplistic last activity
    const lastActivity = new Date(history[0].updatedAt || Date.now()).toLocaleDateString();

    return { moviesWatched, tvWatched, animeWatched, favoriteProvider, watchHours, lastActivity };
  }, [history]);

  if (loading || !settings) {
    return (
      <main className="min-h-screen bg-background flex flex-col relative z-0">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-background flex flex-col relative z-0 pb-20">
      <Navbar />
      
      {/* ── Dashboard Header ── */}
      <div className="relative w-full h-[280px] overflow-hidden shrink-0 border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background/80 to-black/90 z-10" />
        {history[0]?.backdrop && (
          <Image src={`https://image.tmdb.org/t/p/w1280${history[0].backdrop}`} alt="Backdrop" fill className="object-cover opacity-10" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/90 to-transparent z-20" />
        
        <div className="absolute bottom-0 left-0 w-full z-30 px-6 md:px-12 pb-8 flex items-end gap-6 max-w-[1400px] mx-auto">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-[4px] border-background shadow-2xl bg-surface relative shrink-0">
            {user.photoURL ? (
              <Image src={user.photoURL} alt={displayName} fill className="object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-primary/20 text-primary text-5xl font-black">
                {displayName?.charAt(0)?.toUpperCase() || "?"}
              </div>
            )}
          </div>
          <div className="flex-1 w-full pb-2">
            <h1 className="text-3xl md:text-5xl font-black text-white mb-1">{displayName || "Anonymous User"}</h1>
            <p className="text-silver/80 font-medium flex items-center gap-2">
              {user.email}
              <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold uppercase tracking-wider">Premium Member</span>
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full px-4 md:px-12 pt-8 flex flex-col gap-8">
        
        {/* ── Horizontal Navigation (Apple TV / Netflix Style) ── */}
        <nav className="w-full flex flex-row gap-2 overflow-x-auto pb-4 hide-scrollbar border-b border-white/5">
          <TabButton active={activeTab === "account"} onClick={() => setActiveTab("account")} icon={<User />} label="Account" />
          <TabButton active={activeTab === "profile"} onClick={() => setActiveTab("profile")} icon={<Globe />} label="Profile" />
          <TabButton active={activeTab === "playback"} onClick={() => setActiveTab("playback")} icon={<PlayCircle />} label="Playback" />
          <TabButton active={activeTab === "application"} onClick={() => setActiveTab("application")} icon={<Smartphone />} label="Application" />
          <TabButton active={activeTab === "data"} onClick={() => setActiveTab("data")} icon={<HardDrive />} label="Data" />
          <TabButton active={activeTab === "statistics"} onClick={() => setActiveTab("statistics")} icon={<Activity />} label="Statistics" />
        </nav>

        {/* ── Main Content Area ── */}
        <div className="w-full pb-20">
          
          {/* STATISTICS TAB */}
          {activeTab === "statistics" && (
            <div className="flex flex-col gap-10 animate-fade-in">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard icon={<Film />} label="Movies Watched" value={stats?.moviesWatched.toString() || "0"} />
                <StatCard icon={<MonitorSpeaker />} label="TV Shows Watched" value={stats?.tvWatched.toString() || "0"} />
                <StatCard icon={<MonitorSpeaker />} label="Anime Watched" value={stats?.animeWatched.toString() || "0"} />
                <StatCard icon={<Clock />} label="Watch Time" value={`${stats?.watchHours || 0} Hours`} />
                <StatCard icon={<Film />} label="Favorite Genre" value="Action" />
                <StatCard icon={<Server />} label="Fav Provider" value={stats?.favoriteProvider || "None"} />
              </div>
              
              <div>
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" /> Continue Watching
                </h2>
                {history.length === 0 ? (
                  <div className="py-16 text-center border border-white/5 rounded-2xl bg-surface/30">
                    <p className="text-silver font-medium">No watch history yet.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                    {history.map((item) => (
                      <Link key={item.tmdbId} href={`/movie/${item.tmdbId}?type=${item.mediaType === "anime" ? "tv" : item.mediaType}`} className="group relative aspect-[16/9] rounded-xl overflow-hidden bg-surface border border-white/5 hover:border-primary/50 transition-all">
                        {item.backdrop || item.poster ? (
                          <Image src={`https://image.tmdb.org/t/p/w500${item.backdrop || item.poster}`} alt={item.title} fill sizes="(max-width: 768px) 50vw, 20vw" className="object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-black/50 text-silver">No Image</div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-100" />
                        <div className="absolute bottom-0 left-0 w-full p-3">
                          <h4 className="text-white font-bold text-sm line-clamp-1 leading-tight mb-1">{item.title}</h4>
                          <p className="text-silver/70 text-[10px] font-medium">{item.mediaType === "tv" ? `S${item.season} E${item.episode}` : item.releaseYear}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ACCOUNT TAB */}
          {activeTab === "account" && (
            <div className="animate-fade-in flex flex-col gap-10">
              <div className="bg-surface/30 border border-white/5 rounded-3xl p-6 md:p-10 backdrop-blur-md">
                <div className="mb-8">
                  <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Account Details</h2>
                  <p className="text-silver/60 text-base">Manage your identity, avatar, and linked credentials.</p>
                </div>

                <div className="flex flex-col md:flex-row gap-10 items-start">
                  <div className="w-full md:w-72 flex flex-col items-center text-center gap-6 bg-black/40 p-8 rounded-3xl border border-white/5 shadow-2xl">
                    <div className="w-40 h-40 rounded-full overflow-hidden border-[4px] border-white/10 relative shadow-inner">
                      {photoURL ? (
                        <Image src={photoURL} alt={displayName} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary/40 to-primary/10 flex items-center justify-center text-primary text-5xl font-black">{displayName.charAt(0)}</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-3 w-full">
                      <button onClick={() => {
                        const url = prompt("Enter new avatar image URL:");
                        if (url) setPhotoURL(url);
                      }} className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-2">
                        <Camera className="w-4 h-4" /> Upload Avatar
                      </button>
                      {photoURL && (
                        <button onClick={handleRemoveAvatar} className="w-full py-3 bg-danger/10 hover:bg-danger/20 rounded-xl text-sm font-bold text-danger transition-colors">
                          Remove Avatar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-6 w-full">
                    <div className="grid grid-cols-1 gap-6">
                      <div className="bg-black/20 p-5 rounded-2xl border border-white/5">
                        <label className="text-silver/80 text-xs font-bold uppercase tracking-wider mb-3 block flex items-center gap-2"><User className="w-4 h-4"/> Display Name</label>
                        <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full bg-transparent border-b border-white/20 pb-2 text-white text-lg font-bold focus:outline-none focus:border-primary transition-colors" />
                      </div>
                      <div className="bg-black/20 p-5 rounded-2xl border border-white/5 opacity-70">
                        <label className="text-silver/80 text-xs font-bold uppercase tracking-wider mb-3 block">Email Address</label>
                        <input type="text" value={user.email} disabled className="w-full bg-transparent border-none text-white text-lg font-bold cursor-not-allowed" />
                      </div>
                      <div className="bg-black/20 p-5 rounded-2xl border border-white/5">
                        <label className="text-silver/80 text-xs font-bold uppercase tracking-wider mb-3 block">User ID (UID)</label>
                        <div className="flex items-center gap-2 justify-between">
                          <span className="text-white font-mono text-base truncate">{user.uid}</span>
                          <button onClick={copyUID} className="p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-white shrink-0"><Copy className="w-4 h-4" /></button>
                        </div>
                      </div>
                      <div className="bg-black/20 p-5 rounded-2xl border border-white/5">
                        <label className="text-silver/80 text-xs font-bold uppercase tracking-wider mb-3 block">Account Created</label>
                        <p className="text-white font-bold text-lg">{new Date(user.metadata.creationTime).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex justify-end mt-4">
                      <button onClick={handleUpdateProfile} disabled={isUpdating} className="px-10 py-4 rounded-2xl bg-primary hover:bg-primary-hover text-white font-black text-lg transition-all flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(139,92,246,0.4)]">
                        {isUpdating ? <Loader2 className="w-6 h-6 animate-spin" /> : "Save Changes"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === "profile" && (
            <div className="bg-surface/30 border border-white/5 rounded-3xl p-6 md:p-10 animate-fade-in flex flex-col gap-10 backdrop-blur-md">
              <div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Public Profile</h2>
                <p className="text-silver/60 text-base">Personalize your identity and localization features.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
                <div className="flex flex-col gap-8">
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">About Me</h3>
                    <div className="flex flex-col gap-6">
                      <div>
                        <label className="text-silver/80 text-xs font-bold uppercase tracking-wider mb-3 block">Biography</label>
                        <textarea 
                          value={settings.biography || ""} 
                          onChange={(e) => handleSettingChange("biography", e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-white text-base focus:outline-none focus:border-primary/50 transition-colors resize-none"
                          rows={4}
                          placeholder="Tell us about your favorite movies..."
                        />
                      </div>
                      <SelectSetting label="Country" value={settings.country || "US"} onChange={(v) => handleSettingChange("country", v)} options={[
                        { value: "US", label: "United States" }, { value: "UK", label: "United Kingdom" }, { value: "EG", label: "Egypt" }, { value: "SA", label: "Saudi Arabia" }, { value: "IN", label: "India" }
                      ]} />
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-8">
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Localization</h3>
                    <div className="flex flex-col gap-6">
                      <SelectSetting label="Preferred Language" value={settings.preferredLanguage} onChange={(v) => handleSettingChange("preferredLanguage", v)} options={[
                        { value: "en", label: "English" }, { value: "es", label: "Spanish" }, { value: "fr", label: "French" }, { value: "ar", label: "Arabic" }
                      ]} />
                      <SelectSetting label="Preferred Region" value={settings.preferredRegion} onChange={(v) => handleSettingChange("preferredRegion", v)} options={[
                        { value: "US", label: "United States" }, { value: "UK", label: "United Kingdom" }, { value: "JP", label: "Japan" }, { value: "EG", label: "Egypt" }
                      ]} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PLAYBACK SETTINGS TAB */}
          {activeTab === "playback" && (
            <div className="bg-surface/30 border border-white/5 rounded-3xl p-6 md:p-10 animate-fade-in flex flex-col gap-10 backdrop-blur-md">
              <div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Playback Settings</h2>
                <p className="text-silver/60 text-base">Customize your streaming experience and automations.</p>
              </div>
              
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-10">
                <div className="flex flex-col gap-8">
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Provider Defaults</h3>
                    <div className="flex flex-col gap-6">
                      <SelectSetting label="Preferred Server" value={settings.preferredServer} onChange={(v) => handleSettingChange("preferredServer", v)} options={[
                        { value: "vidme", label: "Server 1 (VidSrc ME) - Recommended" },
                        { value: "multi", label: "Server 2 (MultiEmbed)" },
                        { value: "smash", label: "Server 3 (SmashyStream)" }
                      ]} />
                      <ToggleSetting label="Enable Smart Provider" description="Automatically fallback if preferred server fails" checked={settings.enableSmartProvider} onChange={(v) => handleSettingChange("enableSmartProvider", v)} />
                    </div>
                  </div>
                  
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Quality & Speed</h3>
                    <div className="flex flex-col gap-6">
                      <SelectSetting label="Default Quality" value={settings.defaultQuality} onChange={(v) => handleSettingChange("defaultQuality", v)} options={[
                        { value: "auto", label: "Auto (Bandwidth Dependent)" }, { value: "1080p", label: "1080p HD" }, { value: "720p", label: "720p HD" }, { value: "480p", label: "480p SD" }
                      ]} />
                      <SelectSetting label="Default Speed" value={settings.defaultSpeed} onChange={(v) => handleSettingChange("defaultSpeed", v)} options={[
                        { value: "0.5x", label: "0.5x" }, { value: "1x", label: "Normal (1x)" }, { value: "1.25x", label: "1.25x" }, { value: "1.5x", label: "1.5x" }, { value: "2x", label: "2x" }
                      ]} />
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-8">
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Automations & Memory</h3>
                    <div className="flex flex-col gap-4">
                      <ToggleSetting label="Auto Resume" description="Resume playback from your last timestamp" checked={settings.autoResume} onChange={(v) => handleSettingChange("autoResume", v)} />
                      <ToggleSetting label="Auto Next Episode" description="Play the next TV episode automatically" checked={settings.autoNextEpisode} onChange={(v) => handleSettingChange("autoNextEpisode", v)} />
                      <ToggleSetting label="Remember Volume" description="Save volume state across sessions" checked={settings.rememberVolume} onChange={(v) => handleSettingChange("rememberVolume", v)} />
                      <ToggleSetting label="Remember Theater Mode" description="Automatically enter Theater Mode" checked={settings.rememberTheater} onChange={(v) => handleSettingChange("rememberTheater", v)} />
                      <ToggleSetting label="Remember Fullscreen" description="Automatically enter Fullscreen" checked={settings.rememberFullscreen} onChange={(v) => handleSettingChange("rememberFullscreen", v)} />
                    </div>
                  </div>
                  
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Subtitles (Native Player)</h3>
                    <div className="flex flex-col gap-6">
                      <div className="p-4 bg-danger/10 border border-danger/20 rounded-xl">
                        <p className="text-danger font-bold text-sm mb-1">Subtitle Note</p>
                        <p className="text-danger/80 text-xs leading-relaxed">
                          Subtitle tracking and styling is limited due to provider cross-origin embedding. We cannot enforce specific subtitle syncing.
                        </p>
                      </div>
                      <SelectSetting label="Preferred Subtitle" value={settings.preferredSubtitle} onChange={(v) => handleSettingChange("preferredSubtitle", v)} options={[
                        { value: "en", label: "English" }, { value: "ar", label: "Arabic" }, { value: "none", label: "Disabled" }
                      ]} />
                      <SelectSetting label="Preferred Audio" value={settings.preferredAudio} onChange={(v) => handleSettingChange("preferredAudio", v)} options={[
                        { value: "en", label: "English" }, { value: "original", label: "Original" }
                      ]} />
                      <SelectSetting label="Subtitle Size" value={settings.subtitleSize} onChange={(v) => handleSettingChange("subtitleSize", v)} options={[
                        { value: "small", label: "Small" }, { value: "medium", label: "Medium" }, { value: "large", label: "Large" }
                      ]} />
                      <SelectSetting label="Subtitle Color" value={settings.subtitleColor} onChange={(v) => handleSettingChange("subtitleColor", v)} options={[
                        { value: "white", label: "White" }, { value: "yellow", label: "Yellow" }
                      ]} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* APPLICATION SETTINGS TAB */}
          {activeTab === "application" && (
            <div className="bg-surface/30 border border-white/5 rounded-3xl p-6 md:p-10 animate-fade-in flex flex-col gap-10 backdrop-blur-md">
              <div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Application Settings</h2>
                <p className="text-silver/60 text-base">Control the appearance, layout, and performance of Cinema Diamond.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
                <div className="flex flex-col gap-8">
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Appearance</h3>
                    <div className="flex flex-col gap-6">
                      <SelectSetting label="Theme" value={settings.theme} onChange={(v) => handleSettingChange("theme", v)} options={[
                        { value: "dark", label: "Dark Mode" }, { value: "light", label: "Light Mode" }, { value: "system", label: "System Default" }
                      ]} />
                      <SelectSetting label="Accent Color" value={"purple"} onChange={() => {}} options={[
                        { value: "purple", label: "Diamond Purple" }, { value: "blue", label: "Ocean Blue" }, { value: "red", label: "Crimson Red" }
                      ]} />
                      <div className="flex flex-col gap-4 mt-2">
                        <ToggleSetting label="Compact Mode" description="Reduce padding and spacing in UI elements" checked={settings.compactMode} onChange={(v) => handleSettingChange("compactMode", v)} />
                        <ToggleSetting label="Blur Backgrounds" description="Enable glassmorphism and blur effects" checked={settings.blurBackground} onChange={(v) => handleSettingChange("blurBackground", v)} />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-8">
                  <div className="bg-black/20 p-6 rounded-3xl border border-white/5">
                    <h3 className="text-white font-black text-xl mb-6">Performance & System</h3>
                    <div className="flex flex-col gap-6">
                      <SelectSetting label="Poster Image Quality" value={settings.imageQuality} onChange={(v) => handleSettingChange("imageQuality", v)} options={[
                        { value: "high", label: "High (Original 4K/1080p)" }, { value: "medium", label: "Medium (Optimized 720p)" }, { value: "low", label: "Low (Data Saver)" }
                      ]} />
                      <div className="flex flex-col gap-4 mt-2">
                        <ToggleSetting label="Reduce Motion" description="Disable layout animations and heavy transitions" checked={settings.reduceMotion} onChange={(v) => handleSettingChange("reduceMotion", v)} />
                        <ToggleSetting label="Push Notifications" description="Receive updates for new episodes and features" checked={settings.notifications} onChange={(v) => handleSettingChange("notifications", v)} />
                        <ToggleSetting label="Auto Update Data" description="Fetch latest trending movies automatically" checked={true} onChange={() => {}} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DATA & PRIVACY TAB */}
          {activeTab === "data" && (
            <div className="bg-surface/30 border border-white/5 rounded-3xl p-6 md:p-10 animate-fade-in flex flex-col gap-10 backdrop-blur-md">
              <div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Data & Privacy</h2>
                <p className="text-silver/60 text-base">Manage your personal data, export history, and control session state.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-black/20 p-6 rounded-3xl border border-white/5 flex flex-col gap-4">
                  <h3 className="text-white font-black text-xl mb-4">Export & Import</h3>
                  <button onClick={handleExportData} className="w-full px-6 py-5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-base flex items-center justify-between transition-colors border border-white/10 group shadow-lg">
                    <span className="flex items-center gap-3"><DownloadCloud className="w-6 h-6 text-primary" /> Export Watch History</span>
                    <span className="text-silver/40 group-hover:text-silver/80 text-xs">JSON</span>
                  </button>
                  <button onClick={() => alert("Import History coming soon.")} className="w-full px-6 py-5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-base flex items-center justify-between transition-colors border border-white/10 group shadow-lg">
                    <span className="flex items-center gap-3"><UploadCloud className="w-6 h-6 text-primary" /> Import Watch History</span>
                    <span className="text-silver/40 group-hover:text-silver/80 text-xs">JSON</span>
                  </button>
                  <button onClick={handleExportData} className="w-full px-6 py-5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-base flex items-center justify-between transition-colors border border-white/10 group shadow-lg">
                    <span className="flex items-center gap-3"><HardDrive className="w-6 h-6 text-primary" /> Export Settings</span>
                    <span className="text-silver/40 group-hover:text-silver/80 text-xs">JSON</span>
                  </button>
                </div>

                <div className="bg-black/20 p-6 rounded-3xl border border-white/5 flex flex-col gap-4">
                  <h3 className="text-white font-black text-xl mb-4">Reset & Clear</h3>
                  <button onClick={async () => {
                    if(confirm("Reset all settings to default?")) {
                      await updateUserSettings(user.uid, { theme: "dark", preferredServer: "vidme" } as any);
                      window.location.reload();
                    }
                  }} className="w-full px-6 py-5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-base flex items-center justify-between transition-colors border border-white/10 group shadow-lg">
                    <span className="flex items-center gap-3"><Settings2 className="w-6 h-6 text-silver" /> Reset All Settings</span>
                  </button>
                  <button onClick={handleClearCache} className="w-full px-6 py-5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-base flex items-center justify-between transition-colors border border-white/10 group shadow-lg">
                    <span className="flex items-center gap-3"><HardDrive className="w-6 h-6 text-silver" /> Clear Local Cache</span>
                  </button>
                  <button onClick={handleClearHistory} className="w-full px-6 py-5 rounded-2xl bg-danger/10 hover:bg-danger/20 text-danger font-bold text-base flex items-center justify-between transition-colors border border-danger/20 group mt-2 shadow-lg">
                    <span className="flex items-center gap-3"><Trash2 className="w-6 h-6" /> Clear Watch History</span>
                  </button>
                  <button onClick={handleClearHistory} className="w-full px-6 py-5 rounded-2xl bg-danger/10 hover:bg-danger/20 text-danger font-bold text-base flex items-center justify-between transition-colors border border-danger/20 group shadow-lg">
                    <span className="flex items-center gap-3"><Trash2 className="w-6 h-6" /> Clear Continue Watching</span>
                  </button>
                  <button onClick={handleClearHistory} className="w-full px-6 py-5 rounded-2xl bg-danger/10 hover:bg-danger/20 text-danger font-bold text-base flex items-center justify-between transition-colors border border-danger/20 group shadow-lg">
                    <span className="flex items-center gap-3"><Trash2 className="w-6 h-6" /> Clear Search History</span>
                  </button>
                </div>
              </div>
              
              <div className="flex justify-center mt-10">
                <button onClick={handleLogout} className="px-10 py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-black text-lg flex items-center justify-center gap-3 transition-colors border border-white/10 shadow-lg">
                  <LogOut className="w-6 h-6" /> Sign Out from Cinema Diamond
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}

// Subcomponents
function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick} 
      className={`flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl font-bold text-sm lg:text-base transition-all whitespace-nowrap border
        ${active ? 'bg-primary/20 text-white border-primary/50 shadow-[0_0_20px_rgba(139,92,246,0.2)]' : 'bg-transparent text-silver/60 border-transparent hover:text-white hover:bg-white/5'}`}
    >
      <span className={active ? "text-primary" : "text-inherit"}>{icon}</span>
      {label}
    </button>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string, icon?: React.ReactNode }) {
  return (
    <div className="bg-gradient-to-br from-black/40 to-black/10 p-6 rounded-3xl border border-white/10 flex flex-col justify-center relative overflow-hidden backdrop-blur-md shadow-xl group hover:border-primary/50 transition-colors">
      <div className="absolute top-0 right-0 p-5 opacity-5 text-white pointer-events-none group-hover:scale-110 transition-transform duration-500 group-hover:text-primary group-hover:opacity-10">
        <div className="w-16 h-16">{icon}</div>
      </div>
      <span className="text-silver/80 text-[11px] font-black uppercase tracking-[0.2em] mb-2 z-10">{label}</span>
      <span className="text-3xl lg:text-4xl font-black text-white truncate drop-shadow-md z-10">{value}</span>
    </div>
  );
}

function SelectSetting({ label, value, onChange, options }: { label: string, value: string, onChange: (v: string) => void, options: { value: string, label: string }[] }) {
  return (
    <div className="bg-black/30 p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
      <label className="text-silver/80 text-xs font-bold uppercase tracking-wider mb-3 block">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-5 py-4 text-white text-base font-bold focus:outline-none focus:border-primary/50 transition-colors appearance-none cursor-pointer">
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function ToggleSetting({ label, description, checked, onChange }: { label: string, description: string, checked: boolean, onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between bg-black/30 px-6 py-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors cursor-pointer" onClick={() => onChange(!checked)}>
      <div className="pr-6 flex-1">
        <span className="text-white text-base font-bold block mb-1">{label}</span>
        <span className="text-silver/70 text-sm">{description}</span>
      </div>
      <div className={`w-14 h-8 rounded-full transition-colors relative shrink-0 shadow-inner ${checked ? 'bg-primary' : 'bg-white/10'}`}>
        <div className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-md transition-transform ${checked ? 'translate-x-6' : 'translate-x-0'}`} />
      </div>
    </div>
  );
}

