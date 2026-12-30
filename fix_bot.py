import os
import sys
import json
import urllib.request
import urllib.error

KEY = os.environ.get("GROQ_KEY", "")
PATH = os.environ.get("TARGET_FILE", "app/buy-keys/page.tsx")

print("Loomi Bot starting...")
print("Target file:", PATH)

if not KEY:
    print("Fix failed: GROQ_KEY secret is missing")
    sys.exit(1)

try:
    with open(PATH, "r", encoding="utf-8") as f:
        code = f.read()
except FileNotFoundError:
    print("Fix failed: file not found:", PATH)
    sys.exit(1)

if not code.strip():
    print("Fix failed: file is empty:", PATH)
    sys.exit(1)

prompt = (
    "You are a Next.js build fixer. Fix ONLY build errors, TypeScript errors, "
    "and wrong import paths in this file. Keep all existing features, text, "
    "design, and logic exactly as they are. Do not add new features. "
    "Do not remove features. App is Live For Everyone. "
    "Do NOT add 18+, age gate, adult, virtual only, or spam words. "
    "Return ONLY the full fixed code, no explanation, no markdown, no backticks.\n\n"
    "File path: " + PATH + "\n\nCode:\n" + code[:30000]
)

data = {
    "model": "llama-3.3-70b-versatile",
    "messages": [{"role": "user", "content": prompt}],
    "max_tokens": 8000,
    "temperature": 0.1,
}

req = urllib.request.Request(
    "https://api.groq.com/openai/v1/chat/completions",
    data=json.dumps(data).encode("utf-8"),
    headers={
        "Authorization": "Bearer " + KEY,
        "Content-Type": "application/json",
        "User-Agent": "LoomiBot/1.0",
    },
)

try:
    with urllib.request.urlopen(req, timeout=120) as res:
        out = json.loads(res.read().decode("utf-8"))
        fixed = out["choices"][0]["message"]["content"]
        fixed = fixed.replace("```tsx", "").replace("```ts", "").replace("```", "").strip()

        # Safety checks, do not overwrite with broken or half code
        if len(fixed) < len(code) * 0.5:
            print("Fix failed: returned code is too short, not saving")
            sys.exit(1)
        if "export default" not in fixed:
            print("Fix failed: returned code has no export default, not saving")
            sys.exit(1)

        with open(PATH, "w", encoding="utf-8") as f:
            f.write(fixed + "\n")
        print("Fixed and saved:", PATH)

except urllib.error.HTTPError as e:
    print("Fix failed: Groq API error", e.code)
    print(e.read().decode("utf-8", errors="ignore"))
    sys.exit(1)
except Exception as e:
    print("Fix failed:")
    print(str(e))
    sys.exit(1)
