// WCAG relative luminance for the validated six-digit configuration colors.
function luminance(hex:string){const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]}
function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function foreground(color:string){return contrast(color,'#FFFFFF')>=contrast(color,'#000000')?'#FFFFFF':'#000000'}
export function storeTheme(config:{primary:string;accent:string;surface:string}){
 const onPrimary=foreground(config.primary);
 return {'--te-primary':config.primary,'--te-accent':config.accent,'--te-surface':config.surface,'--te-on-primary':onPrimary,'--te-on-accent':foreground(config.accent),'--te-accent-on-primary':contrast(config.primary,config.accent)>=4.5?config.accent:onPrimary};
}
