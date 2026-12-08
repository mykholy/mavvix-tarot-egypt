import {z} from 'zod';
const id=z.string().regex(/^[a-f0-9]{64}$/);
const name=z.string().trim().min(1).max(80);
export const mediaActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('mediaFolderCreate'),name}).strict(),
 z.object({action:z.literal('mediaFolderRename'),id:z.uuid(),name}).strict(),
 z.object({action:z.literal('mediaFolderRemove'),id:z.uuid()}).strict(),
 z.object({action:z.literal('mediaArchive'),id}).strict(),
 z.object({action:z.literal('mediaRestore'),id}).strict(),
 z.object({action:z.literal('mediaOrganize'),id,folderId:z.uuid().nullable(),title:z.string().trim().max(120)}).strict()
]);
export type MediaAction=z.infer<typeof mediaActionSchema>;
export type MediaFolder={id:string;name:string;count:number};
export type MediaItem={id:string;createdAt:string;size:number;used:boolean;archived:boolean;folderId:string|null;title:string};
export type MediaListing={page:number;pages:number;total:number;items:MediaItem[];folders:MediaFolder[]};
