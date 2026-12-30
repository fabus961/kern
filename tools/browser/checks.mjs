import {readFile} from 'node:fs/promises';

// The same versioned functions also run directly via playwright-cli run-code.
export async function use(name,page){
  const script=await readFile(new URL('../'+name+'.js',import.meta.url),'utf8');
  const {default:check}=await import('data:text/javascript;base64,'+Buffer.from('export default '+script).toString('base64'));
  return check(page);
}
