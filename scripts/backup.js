require('dotenv').config();
const fs=require('node:fs');const path=require('node:path');const Database=require('better-sqlite3');
async function main(){
    const source=path.resolve(process.env.DATABASE_PATH||'data/learnio.db');const target=process.argv[2]&&path.resolve(process.argv[2]);
    if(!target||target===source||fs.existsSync(target))throw new Error('Provide a new, unused backup path.');
    if(!fs.existsSync(source))throw new Error('Source database does not exist.');
    fs.mkdirSync(path.dirname(target),{recursive:true});const db=new Database(source,{readonly:true,fileMustExist:true});
    try{await db.backup(target);const copy=new Database(target,{readonly:true,fileMustExist:true});try{if(copy.pragma('integrity_check',{simple:true})!=='ok')throw new Error('Backup integrity check failed.');}finally{copy.close();}console.log('SQLite backup created and integrity checked.');}finally{db.close();}
}
main().catch(e=>{console.error('Backup failed:',e.message);process.exitCode=1;});
