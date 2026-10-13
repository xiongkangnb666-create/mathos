// Portable fallback for this environment, where the Sites plugin's filesystem helpers are absent.
// Keeps repository credentials in memory, reads them over hidden stdin, and packages built assets.
import {spawnSync} from 'node:child_process';import fs from 'node:fs';
const projectId=process.argv[process.argv.indexOf('--project-id')+1];
const manifest=JSON.parse(fs.readFileSync('.openai/hosting.json','utf8'));
if(!projectId||manifest.project_id!==projectId)throw new Error('Site identity mismatch');
if(process.stdin.isTTY)spawnSync('stty',['-echo'],{stdio:'inherit'});
console.log('Ready for Site workflow JSON on stdin (input is hidden).');
let input='';process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>{input+=chunk;if(input.includes('\n')){process.stdin.pause();if(process.stdin.isTTY)spawnSync('stty',['echo'],{stdio:'inherit'});void main(JSON.parse(input.trim())).catch(e=>{console.error(e.message);process.exit(1)})}});
async function main({credential,archivePath,commands=[]}){
 if(credential.auth_mode!=='http_extra_header')throw new Error('Unsupported credential mode');
 const token=credential.token;const env={...process.env,GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:`http.${credential.remote_url}.extraHeader`,GIT_CONFIG_VALUE_0:`Authorization: Bearer ${token}`};
 function run(cmd,args,authenticated=false){const r=spawnSync(cmd,args,{env:authenticated?env:process.env,encoding:'utf8',maxBuffer:10*1024*1024});if(r.status!==0)throw new Error((r.stderr||r.stdout||`${cmd} failed`).replaceAll(token,'[redacted]'));return r.stdout.trim()}
 run('git',['remote','get-url','sites']);if(run('git',['remote','get-url','sites'])!==credential.remote_url)throw new Error('Remote mismatch');
 const remote=run('git',['ls-remote','sites',`refs/heads/${credential.branch}`],true);
 if(remote){run('git',['fetch','sites',credential.branch],true);const check=spawnSync('git',['merge-base','--is-ancestor','FETCH_HEAD','HEAD']);if(check.status!==0)throw new Error('Source branch has unrelated or newer commits; inspect before publishing')}
 for(const command of commands)run(command[0],command.slice(1));
 if(run('git',['status','--porcelain'])){run('git',['add','-A']);run('git',['commit','-m','chore: finalize validated LexiFlow release'])}
 const commit=run('git',['rev-parse','HEAD']);run('git',['push','sites',`HEAD:refs/heads/${credential.branch}`],true);
 const verified=run('git',['ls-remote','sites',`refs/heads/${credential.branch}`],true).split(/\s+/)[0];if(verified!==commit)throw new Error('Pushed commit verification failed');
 if(!archivePath?.startsWith('/'))throw new Error('Archive requires absolute path');run('tar',['-czf',archivePath,'.openai/hosting.json',manifest.static.directory]);
 console.log(JSON.stringify({project_id:projectId,commit_sha:commit,archive:archivePath,checkout_path:process.cwd()}));process.exit(0);
}
