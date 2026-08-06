import urllib.request
import time

def check_health():
    print("[*] Running application health check...")
    url = "http://localhost:3000"
    try:
        start_time = time.time()
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req) as response:
            status = response.getcode()
            load_time = time.time() - start_time
            if status == 200:
                print(f"[+] App is UP. Load time: {load_time:.2f}s")
                return []
            else:
                print(f"[!] App returned status {status}")
                return [f"App returned status {status}"]
    except Exception as e:
        print(f"[-] App is DOWN or unreachable: {e}")
        return ["App is DOWN or unreachable"]

if __name__ == "__main__":
    check_health()
