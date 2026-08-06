import json
import datetime
from scanner import scan_project
from firebase_audit import audit_firebase
from dependency_scan import scan_dependencies
from headers_audit import audit_headers
from health_check import check_health

def generate_report():
    print("[*] Generating Cinema Diamond Security Report...")
    
    issues = []
    issues.extend(scan_project())
    issues.extend(audit_firebase())
    issues.extend(scan_dependencies())
    issues.extend(audit_headers())
    issues.extend(check_health())
    
    report = {
        "timestamp": datetime.datetime.now().isoformat(),
        "project": "Cinema Diamond V3.5",
        "total_issues": len(issues),
        "issues": issues,
        "status": "PASS" if len(issues) == 0 else "FAIL"
    }
    
    with open("security_report.json", "w") as f:
        json.dump(report, f, indent=4)
        
    html = f"""
    <html>
    <head><title>Security Report</title></head>
    <body style="font-family: sans-serif; padding: 2rem;">
        <h1>Cinema Diamond Security Audit</h1>
        <p><strong>Date:</strong> {report['timestamp']}</p>
        <p><strong>Status:</strong> <span style="color: {'green' if report['status'] == 'PASS' else 'red'}">{report['status']}</span></p>
        <h2>Issues Detected ({report['total_issues']})</h2>
        <ul>
            {''.join(f"<li>{i}</li>" for i in issues)}
        </ul>
    </body>
    </html>
    """
    
    with open("security_report.html", "w") as f:
        f.write(html)
        
    print("[+] Report generated: security_report.json and security_report.html")

if __name__ == "__main__":
    generate_report()
