export function downloadPlatform(nav={}){
 const platform=nav.userAgentData?.platform||nav.platform||'',ua=nav.userAgent||'';
 if(/android/i.test(platform+' '+ua))return {id:'android',name:'Android'};
 if(/iphone|ipad|ipod/i.test(platform+' '+ua)||(/mac/i.test(platform)&&nav.maxTouchPoints>1))return {id:'ios',name:'iOS'};
 if(/win/i.test(platform)||/windows/i.test(ua))return {id:'windows',name:'Windows'};
 if(/mac/i.test(platform)||/macintosh|mac os x/i.test(ua))return {id:'macos',name:'macOS'};
 if(/cros/i.test(ua))return {id:'chromeos',name:'ChromeOS'};
 if(/linux/i.test(platform+' '+ua))return {id:'linux',name:'Linux'};
 return {id:'',name:''};
}
