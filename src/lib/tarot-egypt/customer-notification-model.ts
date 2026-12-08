import type {OrderStatus} from './live-model';

export type CustomerNotification={
 id:number;
 reference:string;
 kind:'order'|'booking';
 status:OrderStatus;
 at:string;
 unread:boolean;
};

export type NotificationFeed={
 items:CustomerNotification[];
 page:number;
 pages:number;
 total:number;
 unread:number;
 latestId:number;
};
