import subprocess

def scan_dependencies():
    print("[*] Auditing NPM dependencies...")
    try:
        result = subprocess.run(['npm', 'audit', '--json'], capture_output=True, text=True)
        if result.returncode != 0:
            print("[!] npm audit found vulnerabilities.")
            return ["Vulnerable dependencies detected"]
        print("[+] Dependencies look clean.")
        return []
    except Exception as e:
        print(f"[-] Failed to run npm audit: {e}")
        return ["npm audit failed"]

if __name__ == "__main__":
    scan_dependencies()
