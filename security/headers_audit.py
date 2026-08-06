import urllib.request

def audit_headers():
    print("[*] Auditing HTTP headers...")
    url = "http://localhost:3000"
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req) as response:
            headers = response.headers
            missing = []
            expected_headers = [
                'Content-Security-Policy',
                'X-Content-Type-Options',
                'Strict-Transport-Security',
                'Permissions-Policy',
                'Referrer-Policy'
            ]
            for h in expected_headers:
                if h not in headers:
                    missing.append(h)
            if missing:
                print(f"[!] Missing security headers: {missing}")
                return [f"Missing header: {m}" for m in missing]
            print("[+] Headers are secure.")
            return []
    except Exception as e:
        print(f"[-] Could not connect to localhost:3000 for header audit: {e}")
        return ["App not running on localhost:3000"]

if __name__ == "__main__":
    audit_headers()
