"""Independent provenance, tracked env, key-pattern and backend data privacy scan (no secret output)."""
import json
import os
import re
import stat
import subprocess
from pathlib import Path

root=Path('/app')
terms=['sam'+'rat','sam'+'rat7207','81'+'b648d','copied'+' from','based'+' on another repo']
issues=[]
scanned=0
for base,dirs,files in os.walk(root):
    dirs[:]=[d for d in dirs if d not in {'.git','node_modules','data','test_reports','.venv','venv','__pycache__'}]
    for name in files:
        p=Path(base)/name
        if name.startswith('.env'):continue
        rel=str(p.relative_to(root))
        if any(t in rel.lower() for t in terms):issues.append({'type':'provenance_filename','path':rel})
        try:text=p.read_text()
        except (UnicodeError,OSError):continue
        scanned+=1
        if any(t in text.lower() for t in terms):issues.append({'type':'provenance_text','path':rel})
        if re.search(r'sk-[a-z0-9]{20,}',text,re.I):issues.append({'type':'key_pattern','path':rel})
tracked=subprocess.check_output(['git','-C',str(root),'ls-files'],text=True).splitlines()
envs=[p for p in tracked if re.search(r'(^|/)\.env($|\.)',p) and not p.endswith('.env.example')]
data=root/'backend/data'
permissions={str(p.relative_to(root)):oct(stat.S_IMODE(p.stat().st_mode)) for p in data.rglob('*') if p.is_file() or p.is_dir()}
permissions['backend/data']=oct(stat.S_IMODE(data.stat().st_mode))
leaks=[]
for p in data.rglob('*'):
    if p.is_file():
        content=p.read_bytes()
        if b'TEST_Local_Student' in content or b'TEST_Private_Name' in content:leaks.append(str(p.relative_to(root)))
result={'scanned_files':scanned,'findings':issues,'tracked_env_files':envs,'full_name_data_leaks':leaks,'data_permissions':permissions}
(root/'test_reports/independent_stage2_audit.json').write_text(json.dumps(result,indent=2))
print(json.dumps({'scanned_files':scanned,'findings':issues,'tracked_env_files':envs,'full_name_data_leaks':leaks,'directory_modes':{k:v for k,v in permissions.items() if (root/k).is_dir()},'insecure_files':[k for k,v in permissions.items() if (root/k).is_file() and v!='0o600']},indent=2))