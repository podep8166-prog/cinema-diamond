import json

transcript_path = r"C:\Users\ACER\.gemini\antigravity-ide\brain\f5468c97-645a-4e4e-9c55-4f069bcc852e\.system_generated\logs\transcript_full.jsonl"
out_path = r"C:\Users\ACER\.gemini\antigravity-ide\brain\f5468c97-645a-4e4e-9c55-4f069bcc852e\scratch\master_plan.md"

with open(transcript_path, "r", encoding="utf-8") as f:
    for line in f:
        data = json.loads(line.strip())
        if data.get("type") == "USER_INPUT":
            content = data.get("content", "")
            if "ABSOLUTE EXECUTION RULES" in content or "PHASE 4" in content:
                import os
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                with open(out_path, "w", encoding="utf-8") as out_f:
                    out_f.write(content)
                print("Extracted to master_plan.md")
                break
