import os
import json
import subprocess

def scan_project():
    print("[*] Starting general security scan for Cinema Diamond...")
    issues = []
    
    # Check for hardcoded API keys in src
    try:
        result = subprocess.run(['findstr', '/S', '/I', 'api_key', 'src\\*'], capture_output=True, text=True)
        if result.stdout:
            print("[!] Found potential exposed API keys in source files.")
            issues.append("Exposed API keys in source")
    except Exception:
        pass
    
    print("[*] Scan complete.")
    return issues

if __name__ == "__main__":
    scan_project()
