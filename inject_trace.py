import os
import re

def inject_logs(filepath):
    if not os.path.exists(filepath):
        return
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    lines = content.split('\n')
    new_lines = []
    await_counter = 0

    for i, line in enumerate(lines):
        if "await " in line and not line.strip().startswith("//") and "fetchWithTimeout" not in line:
            await_counter += 1
            filename = os.path.basename(filepath)
            log_before = f'console.log("[TRACE] {filename}:{i+1} START await");'
            log_after = f'console.log("[TRACE] {filename}:{i+1} END await");'
            
            # Find indentation
            indent = len(line) - len(line.lstrip())
            prefix = " " * indent
            
            # Only inject if it's a simple variable assignment or statement (not inside a conditional parameter)
            if re.match(r'^\s*(const|let|var|return)?\s*.*=\s*await\s', line) or re.match(r'^\s*await\s', line):
                new_lines.append(prefix + log_before)
                new_lines.append(line)
                new_lines.append(prefix + log_after)
            else:
                new_lines.append(line)
        else:
            new_lines.append(line)

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write('\n'.join(new_lines))
    print(f"Injected trace logs into {filepath}")

inject_logs("src/lib/streamingResolver.ts")
inject_logs("src/lib/metadataResolver.ts")
inject_logs("src/lib/consumet.ts")
inject_logs("src/lib/tmdb.ts")
