// Verify a backup by copying it into an isolated directory, never over live data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),Database=require('better-sqlite3');
const input=process.argv[2];if(!input||!fs.existsSync(input))throw new Error('Provide an existing backup file.');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'learnio-restore-'));let db;
try{const target=path.join(dir,'restored.db');fs.copyFileSync(input,target);db=new Database(target,{fileMustExist:true});if(db.pragma('integrity_check',{simple:true})!=='ok')throw new Error('Restore integrity check failed.');db.prepare('SELECT COUNT(*) FROM users').get();console.log('Isolated restore verified.');}finally{if(db)db.close();fs.rmSync(dir,{recursive:true,force:true});}
