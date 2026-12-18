// Runs every tests/*.test.js in its own process and totals the PASS / FAIL lines. Usage: node tests/run.js [name-filter]
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
const files=fs.readdirSync(__dirname).filter(f=>f.endsWith('.test.js')&&f.includes(process.argv[2]||'')).sort();let pass=0,fail=0,crashed=0;
for(const f of files){const t0=Date.now(),r=spawnSync(process.execPath,[path.join(__dirname,f)],{encoding:'utf8',maxBuffer:1<<26}),out=(r.stdout||'')+(r.stderr||''),lines=out.split('\n');
 const p=lines.filter(l=>l.startsWith('PASS')).length,x=lines.filter(l=>l.startsWith('FAIL')).length,bad=r.status!==0;pass+=p;fail+=x;if(bad)crashed++;
 console.log(`${bad||x?'✗':'✓'} ${f.padEnd(26)} ${String(p).padStart(3)} passed${x?`, ${x} FAILED`:''}${bad?'  (exit code '+r.status+')':''}  ${((Date.now()-t0)/1000).toFixed(1)}s`);
 if(x||bad)for(const l of lines.filter(l=>l.startsWith('FAIL')||/FAILURE|Error/.test(l)).slice(0,8))console.log('    '+l)}
console.log(`\n${pass} passed, ${fail} failed, ${crashed} test files crashed`);process.exit(fail||crashed?1:0);
