// The racing line's on/off choice from the pause menu survives a reload (a comment once swallowed the code that reads it back).
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
 const off=create({storage:{jjaemuLine:'0'}});await off.tick();ok(off.eval('showLine')===false,'switched off last time: the line starts off');
 const on=create();await on.tick();ok(on.eval('showLine')===true,'never switched: the line starts on');
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
