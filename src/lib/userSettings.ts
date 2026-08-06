import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { sanitizeFirestoreData } from "@/lib/sanitize";

export interface UserSettings {
  // Profile
  biography: string;
  country: string;
  
  // Playback
  preferredServer: string;
  preferredLanguage: string;
  preferredRegion: string;
  preferredSubtitle: string;
  preferredAudio: string;
  defaultQuality: string;
  defaultSpeed: string;
  subtitleSize: string;
  subtitleColor: string;
  rememberVolume: boolean;
  rememberTheater: boolean;
  rememberFullscreen: boolean;
  autoResume: boolean;
  autoNextEpisode: boolean;
  autoPlay: boolean;
  enableSmartProvider: boolean;
  
  // Application
  theme: "dark" | "light" | "system";
  accentColor: string;
  appLanguage: string;
  notifications: boolean;
  imageQuality: "high" | "medium" | "low";
  posterSize: "large" | "medium" | "small";
  reduceMotion: boolean;
  blurBackground: boolean;
  compactMode: boolean;
  autoUpdate: boolean;
}

const defaultSettings: UserSettings = {
  biography: "",
  country: "US",

  preferredServer: "vidme",
  preferredLanguage: "en",
  preferredRegion: "US",
  preferredSubtitle: "en",
  preferredAudio: "en",
  defaultQuality: "auto",
  defaultSpeed: "1x",
  subtitleSize: "medium",
  subtitleColor: "white",
  rememberVolume: true,
  rememberTheater: false,
  rememberFullscreen: false,
  autoResume: true,
  autoNextEpisode: true,
  autoPlay: true,
  enableSmartProvider: true,
  
  theme: "dark",
  accentColor: "purple",
  appLanguage: "en",
  notifications: true,
  imageQuality: "high",
  posterSize: "medium",
  reduceMotion: false,
  blurBackground: true,
  compactMode: false,
  autoUpdate: true
};

export async function getUserSettings(uid: string): Promise<UserSettings> {
  try {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data.settings) {
        return { ...defaultSettings, ...data.settings };
      }
    }
    return defaultSettings;
  } catch (error) {
    console.error("Error fetching user settings:", error);
    return defaultSettings;
  }
}

export async function updateUserSettings(uid: string, settings: Partial<UserSettings>) {
  if (!uid) return;
  try {
    const docRef = doc(db, "users", uid);
    
    // Use the global recursive sanitizer
    const sanitizedSettings = sanitizeFirestoreData(settings);

    if (sanitizedSettings && Object.keys(sanitizedSettings).length > 0) {
      await setDoc(docRef, { settings: sanitizedSettings }, { merge: true });
    }
  } catch (error) {
    console.error("Error updating user settings:", error);
  }
}
