export type LogLevel = "info" | "warn" | "error" | "fatal";

export interface LogEntry {
  level: LogLevel;
  timestamp: string;
  source: string;
  message: string;
  details?: any;
}

class CentralizedLogger {
  private logs: LogEntry[] = [];
  private readonly MAX_LOGS = 1000;

  private addLog(entry: LogEntry) {
    this.logs.unshift(entry);
    if (this.logs.length > this.MAX_LOGS) {
      this.logs.pop();
    }
    
    // In development, also output to console
    if (process.env.NODE_ENV === "development") {
      const formatted = `[${entry.source}] ${entry.message}`;
      if (entry.level === "info") console.log(formatted, entry.details || "");
      if (entry.level === "warn") console.warn(formatted, entry.details || "");
      if (entry.level === "error" || entry.level === "fatal") console.error(formatted, entry.details || "");
    }
  }

  public info(source: string, message: string, details?: any) {
    this.addLog({ level: "info", timestamp: new Date().toISOString(), source, message, details });
  }

  public warn(source: string, message: string, details?: any) {
    this.addLog({ level: "warn", timestamp: new Date().toISOString(), source, message, details });
  }

  public error(source: string, message: string, details?: any) {
    this.addLog({ level: "error", timestamp: new Date().toISOString(), source, message, details });
  }

  public fatal(source: string, message: string, details?: any) {
    this.addLog({ level: "fatal", timestamp: new Date().toISOString(), source, message, details });
    // Future: report to crashlytics/sentry
  }

  public getLogs(): LogEntry[] {
    return this.logs;
  }

  public exportLogs() {
    if (typeof window === "undefined") return;
    const blob = new Blob([JSON.stringify(this.logs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cinema_diamond_error_logs_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const logger = new CentralizedLogger();

if (typeof window !== "undefined") {
  window.addEventListener("unhandledrejection", (event) => {
    logger.fatal("UnhandledPromiseRejection", event.reason?.message || "Unknown promise rejection", event.reason);
  });
  
  window.addEventListener("error", (event) => {
    logger.fatal("GlobalError", event.message, { filename: event.filename, lineno: event.lineno });
  });
}
