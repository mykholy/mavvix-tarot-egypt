import {chromium} from 'playwright';
import nextEnv from '@next/env';
import {neutralizeSavedCopy} from './tarot-neutral-copy.mjs';
nextEnv.loadEnvConfig(process.cwd(),false);
const base=process.env.TAROT_PUBLIC_ORIGIN;
const email=process.env.MAVVIX_TAROT_ADMIN_EMAIL,password=process.env.MAVVIX_TAROT_ADMIN_PASSWORD;
const url=new URL(base);
if(url.origin!==base||!(url.protocol==='https:'||url.protocol==='http:'&&url.hostname==='127.0.0.1')||!email||!password)throw Error('Set trusted origin and owner credentials.');
const browser=await chromium.launch({headless:true});
try{
 const ctx=await browser.newContext({baseURL:base});
 const page=await ctx.newPage();
 await page.goto('/en/admin');
 await page.locator('input[name=email]').fill(email);
 await page.locator('input[name=password]').fill(password);
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('heading',{name:'Overview'}).waitFor();
 async function api(data){
  const response=await ctx.request.post('/api/tarot-egypt',{headers:{Origin:base},data,maxRedirects:0});
  if(!response.ok())throw Error('Owner API rejected request: '+response.status());
  return response.json();
 }
 const before=await api({action:'read'});
 const {config,changes}=neutralizeSavedCopy(before.config);
 console.log(JSON.stringify({revision:before.revision,changes},null,2));
 if(!process.argv.includes('--apply')||!changes.length){console.log('No writes performed.');}
 else{
  await api({action:'save',revision:before.revision,config});
  const after=await api({action:'read'});
  if(neutralizeSavedCopy(after.config).changes.length)throw Error('Verification failed; inspect current config.');
  console.log('Owner API save verified.');
 }
}finally{await browser.close();}
