import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import type {MediaAction} from './media-model';
import type {AdminActor} from './staff-model';
import {recordAudit} from './staff-store';
export function ensureMediaTables(d:DatabaseSync){d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_media_folders(id TEXT PRIMARY KEY,name TEXT NOT NULL COLLATE NOCASE UNIQUE);
 CREATE TABLE IF NOT EXISTS tarot_media_metadata(media_id TEXT PRIMARY KEY REFERENCES tarot_media(id) ON DELETE CASCADE,folder_id TEXT REFERENCES tarot_media_folders(id) ON DELETE SET NULL,title TEXT NOT NULL DEFAULT '');
 CREATE INDEX IF NOT EXISTS tarot_media_metadata_folder ON tarot_media_metadata(folder_id);
 `);}
export function organizeMedia(d:DatabaseSync,a:MediaAction,actor:AdminActor){
 if(actor.role!=='owner')return {error:'forbidden'};
 if(a.action==='mediaFolderCreate'){
  if(d.prepare('SELECT 1 FROM tarot_media_folders WHERE name=?').get(a.name))return {error:'duplicateFolder'};
  if(Number(d.prepare('SELECT count(*) AS n FROM tarot_media_folders').get()?.n)>=100)return {error:'folderLimit'};
  const id=randomUUID();d.prepare('INSERT INTO tarot_media_folders VALUES(?,?)').run(id,a.name);recordAudit(d,actor,a.action,id);return {ok:true,id};
 }
 if(a.action==='mediaOrganize'){
  if(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(a.id)||a.folderId&&!d.prepare('SELECT 1 FROM tarot_media_folders WHERE id=?').get(a.folderId))return {error:'notFound'};
  d.prepare('INSERT INTO tarot_media_metadata VALUES(?,?,?) ON CONFLICT(media_id) DO UPDATE SET folder_id=excluded.folder_id,title=excluded.title').run(a.id,a.folderId,a.title);recordAudit(d,actor,a.action,a.id);return {ok:true};
 }
 if(!d.prepare('SELECT 1 FROM tarot_media_folders WHERE id=?').get(a.id))return {error:'notFound'};
 if(a.action==='mediaFolderRename'){
  if(d.prepare('SELECT 1 FROM tarot_media_folders WHERE name=? AND id!=?').get(a.name,a.id))return {error:'duplicateFolder'};
  d.prepare('UPDATE tarot_media_folders SET name=? WHERE id=?').run(a.name,a.id);
 }else{d.prepare('DELETE FROM tarot_media_folders WHERE id=?').run(a.id);}
 recordAudit(d,actor,a.action,a.id);return {ok:true};
}
